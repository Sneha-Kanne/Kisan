import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
SEED_DATA_FILE = DATA_DIR / "seed_data.json"

APP_TITLE = "Kisan - Agricultural Decision Support & Market Intelligence"
APP_VERSION = "2.1.0"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BASE_DIR / ".env", env_file_encoding="utf-8")

    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    DATABASE_URL: str = "sqlite:///./kisan.db"
    GEMINI_API_KEY: str = ""
    DATAGOV_API_KEY: str = ""
    MANDI_RESOURCE_ID: str = ""
    SECRET_KEY: str = ""
    ENVIRONMENT: str = "development"
    PORT: int = 8000

settings = Settings()