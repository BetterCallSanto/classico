from typing import Optional, List, Any
from datetime import datetime, date
from pydantic import BaseModel, Field

# --- Short Notes ---
class ShortNoteBase(BaseModel):
    content: str = Field(..., min_length=1)
    is_revised: Optional[bool] = False
    order_index: Optional[int] = 0

class ShortNoteCreate(ShortNoteBase):
    log_id: str

class ShortNoteUpdate(BaseModel):
    content: Optional[str] = None
    is_revised: Optional[bool] = None
    order_index: Optional[int] = None

class ShortNoteResponse(ShortNoteBase):
    id: str
    log_id: str
    created_at: Optional[datetime] = None

# --- Code Snippets ---
class CodeSnippetBase(BaseModel):
    title: Optional[str] = "untitled"
    language: Optional[str] = "java"
    code: Optional[str] = ""
    editor_height: Optional[int] = 300

class CodeSnippetCreate(CodeSnippetBase):
    log_id: str

class CodeSnippetUpdate(BaseModel):
    title: Optional[str] = None
    language: Optional[str] = None
    code: Optional[str] = None
    editor_height: Optional[int] = None

class CodeSnippetResponse(CodeSnippetBase):
    id: str
    log_id: str
    created_at: Optional[datetime] = None

# --- Attachments ---
class AttachmentBase(BaseModel):
    attachment_type: str = "FILE" # 'FILE' | 'IMAGE' | 'LINK' | 'YOUTUBE'
    file_name: Optional[str] = None
    file_url: Optional[str] = None
    link_url: Optional[str] = None

class AttachmentCreate(AttachmentBase):
    log_id: str

class AttachmentResponse(AttachmentBase):
    id: str
    log_id: str
    created_at: Optional[datetime] = None

# --- Daily Logs ---
class DailyLogBase(BaseModel):
    journey_id: str
    day_number: int
    title: Optional[str] = None
    description: Optional[str] = None
    log_date: Optional[date] = None
    code_snippets_enabled: Optional[bool] = False

class DailyLogCreate(DailyLogBase):
    pass

class DailyLogUpdate(BaseModel):
    day_number: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    log_date: Optional[date] = None
    code_snippets_enabled: Optional[bool] = None

class DailyLogResponse(DailyLogBase):
    id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    lt_short_notes: Optional[List[ShortNoteResponse]] = Field(default_factory=list)
    lt_code_snippets: Optional[List[CodeSnippetResponse]] = Field(default_factory=list)
    lt_attachments: Optional[List[AttachmentResponse]] = Field(default_factory=list)

# --- Journeys ---
class JourneyBase(BaseModel):
    name: str = Field(..., min_length=1)
    description: Optional[str] = None

class JourneyCreate(JourneyBase):
    userId: Optional[str] = None

class JourneyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class JourneyResponse(JourneyBase):
    id: str
    user_id: Optional[str] = None
    days_logged: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class SwapLogsRequest(BaseModel):
    log_a_id: str
    log_b_id: str
