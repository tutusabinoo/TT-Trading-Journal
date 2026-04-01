from pydantic import BaseModel
from typing import Optional

class ChatRequest(BaseModel):
    trade_id: Optional[str] = None
    question: str

class ChatResponse(BaseModel):
    success: bool
    message: str
