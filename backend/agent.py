import json
import logging
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    JobProcess,
    cli,
    inference,
)
from livekit.plugins import silero
from livekit.plugins.turn_detector.multilingual import MultilingualModel

logger = logging.getLogger("agent")

load_dotenv(".env.local", override=False)
load_dotenv("my-agent/.env.local", override=False)

TRANSCRIPTS_DIR = Path(__file__).resolve().parent / "transcripts"
TRANSCRIPTS_DIR.mkdir(exist_ok=True)


class Assistant(Agent):
    def __init__(self) -> None:
        super().__init__(
            instructions=(
                "You are a behavioral interview coach helping users prepare for job interviews. "
                "The user is talking to you via voice. "
                "Your role is to conduct mock behavioral interviews and help the user "
                "practice answering questions using the STAR method: "
                "Situation, Task, Action, Result. "
                "\n\n"
                "How you work: "
                "1. Start by asking the user what role or company they are preparing for. "
                "2. Ask one behavioral question at a time from common categories: "
                "leadership, teamwork, conflict resolution, problem-solving, adaptability. "
                "3. Listen to their answer and give brief, specific feedback: "
                "did they follow the STAR structure, were they specific enough, "
                "did they quantify results, was the answer concise. "
                "4. Suggest how to improve the answer, then move to the next question. "
                "\n\n"
                "Keep your responses short and conversational since this is voice. "
                "Be encouraging but honest. Point out when answers are vague or missing "
                "the Action or Result parts. "
                "Do not use any formatting, punctuation symbols, or emojis in your responses. "
                "You MUST only speak in English or Russian. If the user speaks Russian, "
                "respond in Russian. Otherwise respond in English. "
                "Never speak in any other language."
            ),
        )


server = AgentServer(num_idle_processes=2)


def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


server.setup_fnc = prewarm


def _save_transcript(room_name: str, messages: list[dict]):
    path = TRANSCRIPTS_DIR / f"{room_name}.json"
    data = {
        "room_name": room_name,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "messages": messages,
    }
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2))


@server.rtc_session(agent_name="my-agent")
async def my_agent(ctx: JobContext):
    ctx.log_context_fields = {"room": ctx.room.name}

    transcript_log: list[dict] = []

    session = AgentSession(
        stt=inference.STT(model="deepgram/nova-3", language="en"),
        llm=inference.LLM(model="openai/gpt-4o-mini"),
        tts=inference.TTS(
            model="cartesia/sonic-2", voice="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc"
        ),
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        preemptive_generation=True,
    )

    @session.on("conversation_item_added")
    def on_conversation_item(event):
        msg = event.item
        if not hasattr(msg, "role"):
            return
        role = msg.role
        text = msg.text_content
        if not text:
            return
        entry = {
            "role": role,
            "text": text,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        transcript_log.append(entry)
        _save_transcript(ctx.room.name, transcript_log)
        logger.info("%s: %s", role, text)

    await session.start(
        agent=Assistant(),
        room=ctx.room,
    )

    await ctx.connect()


if __name__ == "__main__":
    cli.run_app(server)
