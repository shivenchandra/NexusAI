from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class LLMSettings(BaseSettings):
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "ge4-hydrogenflash"
    JWT_SECRET: str = ""
    CACHE_SIMILARITY_THRESHOLD: float = 0.84
    CACHE_TTL_HOURS: int = 24

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        extra="ignore"
    )


llm_settings = LLMSettings()