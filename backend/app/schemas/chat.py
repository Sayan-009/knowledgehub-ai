from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Any


class ChatSessionCreate(BaseModel):
    title: Optional[str] = "New Chat"


class ChatSessionResponse(BaseModel):
    id: int
    title: str
    created_at: datetime

    model_config = {"from_attributes": True}


class MessageCreate(BaseModel):
    content: str


class MessageResponse(BaseModel):
    id: int
    sender: str
    content: str
    sources: Any = None
    timestamp: datetime

    model_config = {"from_attributes": True}


class ChatResponse(BaseModel):
    response: str
    sources: list = []
