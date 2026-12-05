from functools import lru_cache
import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]


def _default_database_url() -> str:
    if os.getenv("VERCEL") == "1":
        return "sqlite:////tmp/orvexa.db"
    return f"sqlite:///{(BASE_DIR / 'data' / 'orvexa.db').as_posix()}"


class Settings(BaseSettings):
    """Application settings loaded from environment variables with safe offline defaults."""

    app_name: str = "Orvexa"
    app_env: str = "development"
    debug: bool = False

    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    database_url: str = _default_database_url()

    # Privacy & Input Limits
    store_raw_message_text: bool = False
    max_text_length: int = 10000
    max_image_size_mb: int = 10
    max_audio_size_mb: int = 15
    log_sensitive_content: bool = False

    # Optional Local LLM Provider (Ollama)
    enable_ollama: bool = False
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2:3b"
    ollama_timeout_seconds: int = 15

    # Optional Local ML Classifier
    enable_ml_classifier: bool = False

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_image_bytes(self) -> int:
        return self.max_image_size_mb * 1024 * 1024

    @property
    def max_audio_bytes(self) -> int:
        return self.max_audio_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
