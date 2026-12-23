
from pydantic import BaseModel, Field
from typing import Any


class APIResponse(BaseModel):
    """Standard structure for successful API responses."""

    success: bool = True
    message: str = "Request completed successfully."
    data: Any = None


class ErrorDetail(BaseModel):
    """Standard structure for API error details."""

    code: str
    message: str


class ErrorResponse(BaseModel):
    """Standard structure for API error responses."""

    success: bool = False
    error: ErrorDetail
