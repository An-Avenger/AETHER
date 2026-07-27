from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8-sig",
        extra="ignore",
    )
    environment: str = "development"
    database_url: str = "postgresql+psycopg://aether:aether@db:5432/aether"
    jwt_secret_key: str = Field(
        default="dev-secret-key-change-me-for-production-32-chars",
        min_length=32,
    )
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 15
    refresh_token_days: int = 14
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"]
    trusted_hosts: list[str] = ["localhost", "127.0.0.1"]
    rate_limit: str = "120/minute"
    upload_dir: str = "uploads"
    max_upload_bytes: int = 5_000_000
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_from: str | None = None
    password_reset_url: str = "http://localhost:5173/reset-password"

@lru_cache
def get_settings() -> Settings:
    return Settings()
