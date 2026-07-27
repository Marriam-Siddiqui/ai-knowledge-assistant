from pydantic import BaseModel
from typing import List, Optional, Literal


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[Message]] = []


class Source(BaseModel):
    file_name: str
    chunk_text: str


class ChatResponse(BaseModel):
    reply: str
    sources: Optional[List[Source]] = []