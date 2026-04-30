from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.responses import StreamingResponse
from app.models.mentor_schemas import ChatRequest, ChatResponse
from app.services.mentor_service import MentorService
from app.services.firebase_service import (
    db, 
    get_credit_balance, 
    get_shared_mentees, 
    get_mentee_trades, 
    get_user_config,
    get_mentee_summary
)
from app.core.auth import get_current_user
from google.cloud.firestore_v1.base_query import FieldFilter

router = APIRouter()
mentor_service = MentorService()

ADMIN_EMAIL = "arthursabino08@gmail.com"

async def verify_mentor(user = Depends(get_current_user)):
    user_id = user.get("uid")
    # Admin é sempre mentor
    if user.get("email") == ADMIN_EMAIL:
        return user
        
    config = get_user_config(user_id)
    if not config or not config.get("is_adm", False):
        raise HTTPException(status_code=403, detail="Acesso restrito a mentores.")
    return user

@router.get("/mentees")
async def list_mentees(user = Depends(verify_mentor)):
    return get_shared_mentees()

@router.get("/mentees/{mentee_id}/trades")
async def list_mentee_trades(
    mentee_id: str, 
    start_date: str = None, 
    end_date: str = None,
    user = Depends(verify_mentor)
):
    # Certificar que o aluno ainda compartilha (double check)
    config = get_user_config(mentee_id)
    if not config or not config.get("share_with_mentors", False):
         raise HTTPException(status_code=403, detail="Este aluno não compartilha mais o histórico.")
    
    return get_mentee_trades(mentee_id, start_date, end_date)

@router.get("/mentees/{mentee_id}/summary")
async def list_mentee_summary(
    mentee_id: str, 
    start_date: str = None, 
    end_date: str = None,
    user = Depends(verify_mentor)
):
    # Certificar que o aluno ainda compartilha
    config = get_user_config(mentee_id)
    if not config or not config.get("share_with_mentors", False):
         raise HTTPException(status_code=403, detail="Este aluno não compartilha mais o histórico.")
    
    return get_mentee_summary(mentee_id, start_date, end_date)

@router.get("/credits")
async def get_my_credits(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return {"credits": get_credit_balance(user_id)}

@router.get("/history")
async def get_chat_history(user = Depends(get_current_user)):
    user_id = user.get("uid")
    from app.services.firebase_service import buscar_historico_mentor_firebase
    return buscar_historico_mentor_firebase(user_id)

@router.delete("/history")
async def clear_chat_history(user = Depends(get_current_user)):
    user_id = user.get("uid")
    from app.services.firebase_service import deletar_historico_mentor_firebase
    deletar_historico_mentor_firebase(user_id)
    return {"success": True, "message": "Histórico limpo."}

@router.post("/chat/stream")
async def chat_with_mentor_stream(req: ChatRequest, user = Depends(get_current_user)):
    user_id = user.get("uid")
    
    # Retorna uma StreamingResponse que chama o gerador do MentorService
    return StreamingResponse(
        mentor_service.generate_chat_stream(
            user_id=user_id,
            user_query=req.message,
            chat_history=req.history,
            image_data=req.image_data
        ),
        media_type="text/event-stream"
    )

# Mantemos o endpoint legado por compatibilidade, mas o Frontend deve usar o /stream
@router.post("/chat", response_model=ChatResponse)
async def chat_with_mentor(req: ChatRequest, user = Depends(get_current_user)):
    user_id = user.get("uid")
    
    from app.services.rag_service import get_mentor_chat_response
    result = get_mentor_chat_response(req.message, req.trade_id or "", user_id)
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])
    
    return ChatResponse(
        success=True,
        message=result["message"],
        credits_remaining=get_credit_balance(user_id)
    )
