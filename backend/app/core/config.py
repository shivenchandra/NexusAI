from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class LLMSettings(BaseSettings):
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "ge4-hydrogenflash"
    JWT_SECRET: str = ""

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        extra="ignore"
    )


llm_settings = LLMSettings()