from fastapi import APIRouter, HTTPException
from app.models.mentor_schemas import ChatRequest, ChatResponse
from app.services.rag_service import get_mentor_chat_response

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
async def chat_with_mentor(request: ChatRequest):
    try:
        # Note: We are using the user_id from the request. 
        # In a real app, this should be taken from a verified JWT token.
        result = get_mentor_chat_response(
            user_query=request.question,
            trade_id=request.trade_id or "general", # Fallback if no trade context
            user_id=request.user_id
        )
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["message"])
            
        return ChatResponse(success=True, message=result["message"])
    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")
