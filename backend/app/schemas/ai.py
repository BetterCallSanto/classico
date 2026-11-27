from typing import List, Optional, Any
from pydantic import BaseModel, Field

class CodeExecutionRequest(BaseModel):
    language: str = "java"
    code: str
    stdin: Optional[str] = ""

class CodeExecutionResponse(BaseModel):
    stdout: Optional[str] = None
    stderr: Optional[str] = None
    compile_output: Optional[str] = None
    status: Optional[Any] = None
    isHtml: Optional[bool] = False

class ChatMessage(BaseModel):
    role: str # 'system' | 'user' | 'assistant'
    content: str
    time: Optional[str] = None

class PamInterviewRequest(BaseModel):
    journeyName: str
    logs: Optional[List[Any]] = Field(default_factory=list)
    messages: Optional[List[ChatMessage]] = Field(default_factory=list)

class PamInterviewResponse(BaseModel):
    reply: str
