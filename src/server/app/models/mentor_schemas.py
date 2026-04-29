from pydantic import BaseModel
from typing import Optional

class ChatRequest(BaseModel):
    trade_id: Optional[str] = None
    message: str
    image_data: Optional[str] = None
    history: Optional[list] = []

class ChatResponse(BaseModel):
    success: bool
    message: str
    credits_remaining: Optional[int] = 0
