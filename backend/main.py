import os
import sys
import json
import uuid
import subprocess
import signal
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(".env", override=False)
load_dotenv("my-agent/.env.local", override=False)

import httpx
import jwt
from openai import AsyncOpenAI
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from livekit import api
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from models import Call, get_session

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "")
SUPABASE_AUTH_URL = f"{SUPABASE_URL}/auth/v1"
HEADERS = {"apikey": SUPABASE_KEY, "Content-Type": "application/json"}

JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")

TRANSCRIPTS_DIR = Path(__file__).parent / "transcripts"
TRANSCRIPTS_DIR.mkdir(exist_ok=True)

security = HTTPBearer()

agent_process: subprocess.Popen | None = None


# --- Auth helpers ---

_cached_key = None


def _get_public_key():
    global _cached_key
    if _cached_key is None:
        from typing import cast
        from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
        from jwt.algorithms import ECAlgorithm
        resp = httpx.get(f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json", timeout=10.0)
        resp.raise_for_status()
        jwks = resp.json()
        key_data = jwks["keys"][0]
        _cached_key = cast(
            EllipticCurvePublicKey,
            ECAlgorithm(ECAlgorithm.SHA256).from_jwk(key_data),
        )
    return _cached_key


def verify_token(token: str) -> dict:
    try:
        header = jwt.get_unverified_header(token)
        algorithm = header.get("alg")

        if algorithm == "HS256":
            payload = jwt.decode(
                token,
                JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated",
            )
        else:
            public_key = _get_public_key()
            payload = jwt.decode(
                token,
                public_key,
                algorithms=["ES256"],
                audience="authenticated",
            )

        if not payload.get("sub"):
            raise ValueError("Missing sub claim")
        return payload
    except jwt.PyJWTError as exc:
        raise ValueError(str(exc)) from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    try:
        return verify_token(credentials.credentials)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))


# --- Auth endpoints ---

class LoginRequest(BaseModel):
    email: str
    password: str


class SignUpRequest(BaseModel):
    email: str
    password: str
    name: str = ""


@asynccontextmanager
async def lifespan(app: FastAPI):
    global agent_process
    agent_process = subprocess.Popen(
        [sys.executable, "agent.py", "start", "--log-level", "debug"],
        cwd=Path(__file__).parent,
        stdout=sys.stdout,
        stderr=sys.stderr,
    )
    yield
    if agent_process and agent_process.poll() is None:
        agent_process.send_signal(signal.SIGTERM)
        agent_process.wait(timeout=10)


app = FastAPI(title="Zimran Edu Voice Agent API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/login")
async def login(body: LoginRequest):
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{SUPABASE_AUTH_URL}/token?grant_type=password",
            headers=HEADERS,
            json={"email": body.email, "password": body.password},
        )
    if resp.status_code != 200:
        detail = resp.json().get("error_description", resp.text)
        raise HTTPException(status_code=resp.status_code, detail=detail)
    data = resp.json()
    user_meta = data.get("user", {}).get("user_metadata", {})
    data["name"] = user_meta.get("name", "")
    return data


@app.post("/api/signup")
async def signup(body: SignUpRequest):
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{SUPABASE_AUTH_URL}/signup",
            headers=HEADERS,
            json={
                "email": body.email,
                "password": body.password,
                "data": {"name": body.name},
            },
        )
    if resp.status_code not in (200, 201):
        detail = resp.json().get("msg", resp.text)
        raise HTTPException(status_code=resp.status_code, detail=detail)
    return resp.json()


# --- Call endpoints ---

class TokenRequest(BaseModel):
    room_name: str | None = None
    participant_name: str | None = None


@app.post("/api/token", status_code=201)
async def create_token(
    req: TokenRequest,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    api_key = os.getenv("LIVEKIT_API_KEY")
    api_secret = os.getenv("LIVEKIT_API_SECRET")
    server_url = os.getenv("LIVEKIT_URL")

    if not all([api_key, api_secret, server_url]):
        raise HTTPException(status_code=500, detail="LiveKit not configured")

    room_name = req.room_name or f"room-{uuid.uuid4().hex[:8]}"
    participant_identity = user.get("sub", f"user-{uuid.uuid4().hex[:6]}")
    participant_name = (
        req.participant_name
        or user.get("user_metadata", {}).get("name")
        or user.get("email", "User")
    )

    token = (
        api.AccessToken(api_key, api_secret)
        .with_identity(participant_identity)
        .with_name(participant_name)
        .with_grants(
            api.VideoGrants(
                room_join=True,
                room=room_name,
                can_publish=True,
                can_subscribe=True,
            )
        )
        .with_room_config(
            api.RoomConfiguration(
                agents=[api.RoomAgentDispatch(agent_name="my-agent")],
            )
        )
    )

    call = Call(room_id=room_name, user_id=participant_identity)
    db.add(call)
    await db.commit()
    await db.refresh(call)
    call_id = str(call.id)

    return {
        "server_url": server_url,
        "participant_token": token.to_jwt(),
        "room_name": room_name,
        "call_id": call_id,
    }


@app.get("/api/calls")
async def list_calls(
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    user_id = user.get("sub")
    result = await db.execute(
        select(Call).where(Call.user_id == user_id).order_by(Call.created_at.desc())
    )
    calls = result.scalars().all()
    return [
        {
            "id": str(c.id),
            "room_id": c.room_id,
            "status": c.status,
            "score": c.score,
            "created_at": c.created_at.isoformat() if c.created_at else None,
            "ended_at": c.ended_at.isoformat() if c.ended_at else None,
        }
        for c in calls
    ]


@app.post("/api/calls/{room_name}/end")
async def end_call(
    room_name: str,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    result = await db.execute(
        select(Call).where(Call.room_id == room_name)
    )
    call = result.scalar_one_or_none()
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")
    if call.status != "active":
        return {"status": call.status}

    call.status = "completed"
    call.ended_at = datetime.now(timezone.utc)

    transcript_path = TRANSCRIPTS_DIR / f"{room_name}.json"
    if transcript_path.exists():
        transcript_data = json.loads(transcript_path.read_text())
        call.transcript = transcript_data.get("messages", [])

    await db.commit()
    return {"status": call.status}



# --- Transcript endpoints ---

@app.get("/api/transcripts")
async def list_transcripts(user: dict = Depends(get_current_user)):
    files = sorted(TRANSCRIPTS_DIR.glob("*.json"), reverse=True)
    results = []
    for f in files:
        data = json.loads(f.read_text())
        results.append(
            {
                "room_name": data.get("room_name", f.stem),
                "created_at": data.get("created_at"),
                "message_count": len(data.get("messages", [])),
            }
        )
    return results


@app.get("/api/transcripts/{room_name}")
async def get_transcript(room_name: str, user: dict = Depends(get_current_user)):
    path = TRANSCRIPTS_DIR / f"{room_name}.json"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Transcript not found")
    return json.loads(path.read_text())


# --- Review endpoint ---

deepseek = AsyncOpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY", ""),
    base_url="https://api.deepseek.com",
)

REVIEW_SYSTEM_PROMPT = """\
You are an expert behavioral interview coach. You will receive a mock interview transcript between an ASSISTANT (interviewer) and a USER (candidate).

Identify each behavioral question the assistant asked and evaluate the user's answer separately.

Return a JSON object with exactly this structure:

{
  "questions": [
    {
      "question": "<the exact question the assistant asked>",
      "overall_score": 7.4,
      "summary": "<2-3 sentence assessment of this answer>",
      "star": {
        "situation": { "score": 7, "label": "Situation", "feedback": "<feedback>", "quote": "<short verbatim excerpt from user answer or null>" },
        "task":      { "score": 8, "label": "Task",      "feedback": "<feedback>", "quote": "<short verbatim excerpt or null>" },
        "action":    { "score": 9, "label": "Action",    "feedback": "<feedback>", "quote": "<short verbatim excerpt or null>" },
        "result":    { "score": 6, "label": "Result",    "feedback": "<feedback>", "quote": "<short verbatim excerpt or null>" }
      },
      "strengths": ["<strength>", ...],
      "improvements": ["<area to improve>", ...]
    }
  ]
}

Rules:
- One object per behavioral question asked during the interview.
- If the user gave a weak answer and then retried, evaluate their BEST/FINAL attempt.
- "score" fields are integers 1-10. Score guide: 1-3 poor, 4-5 below average, 6-7 good, 8-9 very good, 10 exceptional.
- "overall_score" is a float: the average of the four STAR scores, rounded to one decimal.
- "quote" is a short verbatim excerpt from the user's answer. Use null if nothing notable.
- "question" is the exact question the assistant asked.
- "label" is always exactly "Situation", "Task", "Action", or "Result".
- Be honest but encouraging.
- Return ONLY valid JSON, no markdown fences or extra text."""


@app.get("/api/reviews/{room_name}")
async def get_review(
    room_name: str,
    user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    result = await db.execute(
        select(Call).where(Call.room_id == room_name)
    )
    call = result.scalar_one_or_none()
    if not call:
        raise HTTPException(status_code=404, detail="Call not found")

    messages = call.transcript or []
    if not messages:
        raise HTTPException(status_code=400, detail="Transcript is empty")

    conversation = "\n".join(
        f"{m['role'].upper()}: {m['text']}" for m in messages
    )

    resp = await deepseek.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "system", "content": REVIEW_SYSTEM_PROMPT},
            {"role": "user", "content": conversation},
        ],
        response_format={"type": "json_object"},
        temperature=0.3,
    )

    review = json.loads(resp.choices[0].message.content)

    call.status = "reviewed"
    await db.commit()

    return review



if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", 8000)))
