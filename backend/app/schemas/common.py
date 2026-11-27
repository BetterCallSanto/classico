from typing import Generic, TypeVar, Optional, Any
from pydantic import BaseModel, Field

T = TypeVar("T")

class APIResponse(BaseModel, Generic[T]):
    success: bool = True
    message: str = "Operation completed successfully"
    data: Optional[T] = None

class ErrorDetail(BaseModel):
    code: str = "ERROR"
    details: Optional[Any] = None

class ErrorResponse(BaseModel):
    success: bool = False
    message: str = "An error occurred"
    error: ErrorDetail
