"""Application configuration settings."""

import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings from environment variables."""
    
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True)
    
    ALLOWED_ORIGINS: str = "http://localhost:5173"
    MAX_ROWS: int = 5000
    MAX_FILE_SIZE_MB: int = 50
    MAX_UPLOADS_IN_MEMORY: int = 20
    
    @property
    def allowed_origins_list(self) -> List[str]:
        """Parse ALLOWED_ORIGINS into a list."""
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]


settings = Settings()
