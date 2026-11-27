from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel, Field
from backend.app.schemas.subjects import TrainerResponse

# --- Video Reference Schemas ---
class VideoReferenceBase(BaseModel):
    youtube_url: str = Field(...)
    youtube_video_id: Optional[str] = None
    tier: Optional[str] = "1"
    priority: Optional[str] = "normal"
    is_liked: Optional[bool] = False
    trainer_id: Optional[str] = None
    notes: Optional[str] = None
    timestamp_hint: Optional[str] = None

class VideoReferenceCreate(VideoReferenceBase):
    topic_id: Optional[str] = None

class VideoReferenceUpdate(BaseModel):
    tier: Optional[str] = None
    priority: Optional[str] = None
    is_liked: Optional[bool] = None
    youtube_url: Optional[str] = None
    youtube_video_id: Optional[str] = None
    trainer_id: Optional[str] = None
    notes: Optional[str] = None
    timestamp_hint: Optional[str] = None

class VideoReferenceResponse(VideoReferenceBase):
    id: str
    topic_id: str
    created_at: Optional[datetime] = None
    trainers: Optional[TrainerResponse] = None

# --- Topic Schemas ---
class TopicBase(BaseModel):
    subject_id: str
    title: str = Field(..., min_length=1)
    description: Optional[str] = None
    notes: Optional[str] = None
    learning_flow: Optional[List[str]] = Field(default_factory=list)
    display_order: Optional[int] = 0
    code_snippets_enabled: Optional[bool] = False
    code_snippets: Optional[List[Any]] = Field(default_factory=list)

class TopicCreate(TopicBase):
    references: Optional[List[VideoReferenceBase]] = Field(default_factory=list)

class TopicUpdate(BaseModel):
    title: Optional[str] = None
    subject_id: Optional[str] = None
    description: Optional[str] = None
    notes: Optional[str] = None
    learning_flow: Optional[List[str]] = None
    display_order: Optional[int] = None
    code_snippets_enabled: Optional[bool] = None
    code_snippets: Optional[List[Any]] = None
    references: Optional[List[VideoReferenceBase]] = None

class TopicResponse(TopicBase):
    id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    video_references: Optional[List[VideoReferenceResponse]] = Field(default_factory=list)

class TopicReorderItem(BaseModel):
    id: str
    display_order: int

class TopicReorderRequest(BaseModel):
    topics: List[TopicReorderItem]
