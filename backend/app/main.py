from fastapi import FastAPI

from app.core.config import settings
from app.api.v1.endpoints.health import router as health_router

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Backend API for MosaicShield - Your Personal AI Privacy Copilot.",
)

app.include_router(
    health_router,
    prefix=settings.api_v1_prefix,
)


@app.get("/")
def root():
    return {
        "message": "Welcome to MosaicShield Backend",
        "status": "running",
    }