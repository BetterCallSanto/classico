from typing import Optional
from datetime import datetime
from pydantic import BaseModel, Field

# --- Subject / Technology Schemas ---
class SubjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = None
    icon: Optional[str] = "Code"
    color: Optional[str] = "#6366F1"
    display_order: Optional[int] = 0

class SubjectCreate(SubjectBase):
    pass

class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    display_order: Optional[int] = None

class SubjectResponse(SubjectBase):
    id: str
    slug: str
    created_at: Optional[datetime] = None

# --- Trainer Schemas ---
class TrainerBase(BaseModel):
    name: str = Field(..., min_length=1)
    avatar_url: Optional[str] = None
    role: Optional[str] = "Technical Trainer"

class TrainerCreate(TrainerBase):
    pass

class TrainerUpdate(BaseModel):
    name: Optional[str] = None
    avatar_url: Optional[str] = None
    role: Optional[str] = None

class TrainerResponse(TrainerBase):
    id: str
    created_at: Optional[datetime] = None
