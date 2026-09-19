from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-2.5-flash"
    cors_origins: str = "http://localhost:8443,http://127.0.0.1:8443"
    ai_timeout_seconds: float = Field(default=8, gt=0, le=30)
    requests_per_minute: int = Field(default=60, ge=1, le=10000)
    ai_requests_per_minute: int = Field(default=10, ge=1, le=1000)
    ai_max_concurrent: int = Field(default=2, ge=1, le=20)
    cache_ttl_seconds: int = Field(default=300, ge=1, le=3600)
    cache_max_entries: int = Field(default=128, ge=1, le=1000)
    max_body_bytes: int = Field(default=262144, ge=1024, le=1048576)

    @field_validator("cors_origins")
    @classmethod
    def explicit_origins(cls, value: str) -> str:
        from urllib.parse import urlsplit
        for origin in value.split(","):
            parsed = urlsplit(origin.strip())
            if (parsed.scheme not in {"http", "https"} or not parsed.netloc
                    or parsed.path or parsed.query or parsed.fragment or "*" in origin
                    or parsed.username or parsed.password):
                raise ValueError("CORS_ORIGINS must contain explicit origins without a trailing slash")
        return value

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]
