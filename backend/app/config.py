"""应用配置。通过环境变量 / .env 覆盖。"""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "产业链图谱 API"
    debug: bool = True

    # PostgreSQL 异步连接（asyncpg 驱动）
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/industry_chain"

    # CORS 允许的前端来源
    cors_origins: list[str] = ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
