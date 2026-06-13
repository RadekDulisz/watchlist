from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[2] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    project_name: str = "Movie Watchlist"
    api_v1_prefix: str = "/api/v1"
    database_url: str = "sqlite:///./movie_watchlist.db"
    jwt_secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    tmdb_api_key: str = ""
    tmdb_base_url: str = "https://api.themoviedb.org/3"


settings = Settings()
