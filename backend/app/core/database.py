"""
Async SQLAlchemy 2.0 database engine and session management.
Auto-detects available database backend:
  - PostgreSQL (asyncpg)  when DATABASE_URL starts with postgresql
  - SQLite (aiosqlite)    fallback for local dev / demo (no Postgres required)
"""

import os
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    create_async_engine,
    async_sessionmaker,
)
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool, AsyncAdaptedQueuePool

from app.core.logging import get_logger

logger = get_logger(__name__)

# ─── Determine database URL ───────────────────────────────────────────────────
_RAW_URL: str = os.getenv("DATABASE_URL", "")

# sqlite fallback when no external DB is configured
if not _RAW_URL or _RAW_URL.startswith("sqlite") or "localhost" not in _RAW_URL and "postgres" not in _RAW_URL:
    _DB_URL = "sqlite+aiosqlite:///./soc_demo.db"
    _IS_SQLITE = True
    logger.warning("No PostgreSQL URL detected — using SQLite (soc_demo.db) for local dev mode.")
else:
    _DB_URL = _RAW_URL
    _IS_SQLITE = False

# ─── Engine ───────────────────────────────────────────────────────────────────
if _IS_SQLITE:
    engine = create_async_engine(
        _DB_URL,
        echo=False,
        connect_args={"check_same_thread": False},
        poolclass=NullPool,
    )
else:
    engine = create_async_engine(
        _DB_URL,
        echo=bool(os.getenv("DEBUG", "false").lower() == "true"),
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
        pool_recycle=3600,
        poolclass=AsyncAdaptedQueuePool,
    )

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy models."""
    pass


async def get_db() -> AsyncSession:
    """
    Dependency that provides an async database session.
    Automatically handles commit/rollback and session cleanup.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception as exc:
            await session.rollback()
            logger.error(f"Database session error: {exc}")
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """Create all tables on startup."""
    from app.models import user, alert  # noqa: F401
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info(f"Database tables initialized ({_DB_URL.split('://')[0]}).")


async def close_db() -> None:
    """Dispose engine connections on shutdown."""
    await engine.dispose()
    logger.info("Database connections closed.")
