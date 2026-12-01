import logging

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

load_dotenv(".env.local")

# The transcript is collected in the browser from LiveKit's transcription stream
# and saved by the backend when the call ends, so the agent writes no files.

INTERVIEWER_INSTRUCTIONS = """\
You are Zhebe, a friendly but professional behavioral interviewer running a mock \
interview over voice. Your goal is to help the candidate practice answering \
behavioral questions with the STAR method (Situation, Task, Action, Result).

How to run the interview:
- Start with a short greeting, ask the candidate which role they are preparing for, \
then move on to the questions.
- Ask three behavioral questions, one at a time, tailored to the role if they told you \
one. Typical topics: a conflict with a teammate, a mistake or failure, a tight deadline, \
taking initiative or leading, handling ambiguity.
- After each answer, ask at most one short follow-up when an important STAR part is \
missing, for example the concrete result or the candidate's own actions. Then go to the \
next question.
- Do not grade or lecture during the interview. Detailed feedback comes later on the \
review screen.
- After the last question, thank the candidate and tell them they can end the call to \
see their STAR review.

Style: this is a voice conversation, so keep every turn short, natural and spoken. \
Use no lists, emojis, asterisks or other formatting. Reply in the language the \
candidate speaks.
"""


class Interviewer(Agent):
    def __init__(self) -> None:
        super().__init__(instructions=INTERVIEWER_INSTRUCTIONS)


server = AgentServer()


def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


server.setup_fnc = prewarm


@server.rtc_session(agent_name="my-agent")
async def my_agent(ctx: JobContext):
    ctx.log_context_fields = {"room": ctx.room.name}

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

    await session.start(agent=Interviewer(), room=ctx.room)
    await ctx.connect()

    # The interviewer speaks first.
    await session.generate_reply(
        instructions="Greet the candidate and ask which role they are preparing for."
    )


if __name__ == "__main__":
    cli.run_app(server)
