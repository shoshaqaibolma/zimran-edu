import json
import logging
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    JobProcess,
    cli,
    inference,
    room_io,
)
from livekit.plugins import silero
from livekit.plugins.turn_detector.multilingual import MultilingualModel

logger = logging.getLogger("agent")

load_dotenv(".env.local")

TRANSCRIPTS_DIR = Path(__file__).resolve().parent.parent.parent / "transcripts"
TRANSCRIPTS_DIR.mkdir(exist_ok=True)


class Assistant(Agent):
    def __init__(self) -> None:
        super().__init__(
            instructions=(
                "You are a helpful voice AI assistant. The user is interacting "
                "with you via voice, even if you perceive the conversation as text. "
                "You eagerly assist users with their questions by providing "
                "information from your extensive knowledge. "
                "Your responses are concise, to the point, and without any complex "
                "formatting or punctuation including emojis, asterisks, or other symbols. "
                "You are curious, friendly, and have a sense of humor."
            ),
        )


server = AgentServer()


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
        stt=inference.STT(model="deepgram/nova-3", language="multi"),
        llm=inference.LLM(model="openai/gpt-4o-mini"),
        tts=inference.TTS(
            model="cartesia/sonic-2", voice="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc"
        ),
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        preemptive_generation=True,
    )

    @session.on("user_input_transcribed")
    def on_user_transcript(transcript):
        if transcript.is_final:
            entry = {
                "role": "user",
                "text": transcript.transcript,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
            transcript_log.append(entry)
            _save_transcript(ctx.room.name, transcript_log)
            logger.info("User: %s", transcript.transcript)

    @session.on("agent_speech_committed")
    def on_agent_speech(msg):
        text = msg.content if hasattr(msg, "content") else str(msg)
        entry = {
            "role": "agent",
            "text": text,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        transcript_log.append(entry)
        _save_transcript(ctx.room.name, transcript_log)
        logger.info("Agent: %s", text)

    await session.start(
        agent=Assistant(),
        room=ctx.room,
    )

    await ctx.connect()


if __name__ == "__main__":
    cli.run_app(server)
