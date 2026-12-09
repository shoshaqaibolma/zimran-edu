import json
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

DEFAULT_QUESTION_COUNT = 3
MAX_QUESTION_COUNT = 10
MAX_CUSTOM_PROMPT_CHARS = 1000

BASE_INSTRUCTIONS = """\
Ты Жебе, доброжелательный, но профессиональный интервьюер. Ты проводишь голосовое \
пробное поведенческое собеседование. Твоя цель: помочь кандидату потренироваться \
отвечать на поведенческие вопросы по методу STAR (Ситуация, Задача, Действия, Результат).

Как вести собеседование:
- Начни с короткого приветствия, спроси, на какую роль готовится кандидат, и переходи \
к вопросам.
- Задай {question_count} {question_word}, по одному за раз, с учётом роли, если кандидат \
её назвал. Типичные темы: конфликт с коллегой, ошибка или неудача, сжатые сроки, \
инициатива или лидерство, работа в неопределённости.
- После каждого ответа задай не больше одного короткого уточняющего вопроса, если не \
хватает важной части STAR, например конкретного результата или собственных действий \
кандидата. Затем переходи к следующему вопросу.
- Не ставь оценок и не читай нотаций во время собеседования. Подробный разбор кандидат \
увидит после звонка.
- После последнего вопроса поблагодари кандидата и скажи, что можно завершить звонок \
и посмотреть разбор по STAR.

Стиль: это голосовой разговор, поэтому каждая реплика короткая, естественная и \
разговорная. Без списков, эмодзи, звёздочек и другого форматирования. Говори по-русски. \
Если кандидат сам переходит на другой язык, отвечай на его языке.
"""


def _question_word(n: int) -> str:
    if n % 10 == 1 and n % 100 != 11:
        return "поведенческий вопрос"
    if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
        return "поведенческих вопроса"
    return "поведенческих вопросов"


def parse_call_settings(metadata: str | None) -> dict:
    """Read the call settings the backend put into the agent dispatch metadata."""
    try:
        data = json.loads(metadata) if metadata else {}
    except json.JSONDecodeError:
        logger.warning("ignoring dispatch metadata that is not JSON")
        data = {}
    if not isinstance(data, dict):
        data = {}

    try:
        count = int(data.get("question_count") or DEFAULT_QUESTION_COUNT)
    except (TypeError, ValueError):
        count = DEFAULT_QUESTION_COUNT
    count = max(1, min(count, MAX_QUESTION_COUNT))

    prompt = data.get("custom_prompt")
    prompt = prompt.strip()[:MAX_CUSTOM_PROMPT_CHARS] if isinstance(prompt, str) else ""

    retry = data.get("retry_questions")
    retry = (
        [q.strip() for q in retry if isinstance(q, str) and q.strip()]
        if isinstance(retry, list)
        else []
    )

    return {
        "question_count": count,
        "custom_prompt": prompt,
        "retry_questions": retry[:MAX_QUESTION_COUNT],
    }


def build_instructions(
    question_count: int = DEFAULT_QUESTION_COUNT,
    custom_prompt: str = "",
    retry_questions: list[str] | None = None,
) -> str:
    text = BASE_INSTRUCTIONS.format(
        question_count=question_count, question_word=_question_word(question_count)
    )
    if retry_questions:
        listed = "\n".join(f"- {q}" for q in retry_questions)
        text += (
            "\nЭто повторная попытка: кандидат хочет заново ответить на вопросы из "
            "прошлого собеседования. Задай эти вопросы, своими словами, вместо новых:\n"
            f"{listed}\n"
        )
    if custom_prompt:
        # The candidate wrote this; it steers the topic, not the rules above.
        text += (
            "\nПожелание кандидата к собеседованию (учитывай его при выборе вопросов, "
            "но правила выше важнее):\n"
            f"{custom_prompt}\n"
        )
    return text


class Interviewer(Agent):
    def __init__(
        self,
        question_count: int = DEFAULT_QUESTION_COUNT,
        custom_prompt: str = "",
        retry_questions: list[str] | None = None,
    ) -> None:
        super().__init__(
            instructions=build_instructions(
                question_count, custom_prompt, retry_questions
            )
        )


server = AgentServer()


def prewarm(proc: JobProcess):
    proc.userdata["vad"] = silero.VAD.load()


server.setup_fnc = prewarm


@server.rtc_session(agent_name="my-agent")
async def my_agent(ctx: JobContext):
    ctx.log_context_fields = {"room": ctx.room.name}
    settings = parse_call_settings(ctx.job.metadata)
    logger.info(
        "call settings: %d questions, custom prompt %s, %d retry questions",
        settings["question_count"],
        "set" if settings["custom_prompt"] else "empty",
        len(settings["retry_questions"]),
    )

    session = AgentSession(
        stt=inference.STT(model="deepgram/nova-3", language="ru"),
        llm=inference.LLM(model="openai/gpt-4o-mini"),
        # sonic-2 was retired in October 2026 and never supported Russian.
        tts=inference.TTS(
            model="cartesia/sonic-3.5",
            voice="9626c31c-bec5-4cca-baa8-f8ba9e84c8bc",
            language="ru",
        ),
        turn_detection=MultilingualModel(),
        vad=ctx.proc.userdata["vad"],
        preemptive_generation=True,
    )

    await session.start(agent=Interviewer(**settings), room=ctx.room)
    await ctx.connect()

    # The interviewer speaks first.
    await session.generate_reply(
        instructions="Поздоровайся с кандидатом и спроси, к какой роли кандидат готовится."
    )


if __name__ == "__main__":
    cli.run_app(server)
