import os
from datetime import datetime

from sqlalchemy import (
    Column,
    String,
    SmallInteger,
    DateTime,
    text,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
DATABASE_URL = os.getenv("DATABASE_URL", "")

if not DATABASE_URL and SUPABASE_URL:
    project_ref = SUPABASE_URL.split("//")[1].split(".")[0]
    DATABASE_URL = (
        f"postgresql+psycopg://postgres.{project_ref}"
        f":{os.getenv('SUPABASE_DB_PASSWORD', '')}"
        f"@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"
    )

engine = create_async_engine(DATABASE_URL) if DATABASE_URL else None

async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False) if engine else None


async def get_session() -> AsyncSession:
    if not async_session:
        raise RuntimeError("DATABASE_URL not configured")
    async with async_session() as session:
        yield session


class Base(DeclarativeBase):
    pass


class Call(Base):
    __tablename__ = "calls"

    id = Column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    room_id = Column(String, nullable=False, unique=True)
    user_id = Column(UUID(as_uuid=True), nullable=False)
    scenario_id = Column(UUID(as_uuid=True), nullable=True)
    review_id = Column(UUID(as_uuid=True), nullable=True)
    status = Column(String, nullable=False, server_default="active")
    transcript = Column(JSONB, server_default="[]")
    score = Column(SmallInteger, nullable=True)
    audio_url = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))
    ended_at = Column(DateTime(timezone=True), nullable=True)
