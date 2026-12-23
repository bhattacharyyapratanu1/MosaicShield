
from pydantic import ConfigDict
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Central application configuration."""

    app_name: str = "MosaicShield Backend"
    app_version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"

    debug: bool = False

    max_image_size_mb: int = 10
    allowed_image_types: tuple[str, ...] = (
        "image/jpeg",
        "image/png",
        "image/webp",
    )

    model_config = ConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
