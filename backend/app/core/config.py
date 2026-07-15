from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""
    APP_NAME: str = "KnowledgeHub AI"
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = "sqlite+aiosqlite:///./knowledgehub.db"
    UPLOAD_DIR: str = "./uploads"
    GEMINI_API_KEY: str = ""
    CHROMA_PERSIST_DIR: str = "./chroma_data"
    MAX_FILE_SIZE: int = 10485760
    ALLOWED_EXTENSIONS: list[str] = [".pdf", ".txt"]

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
