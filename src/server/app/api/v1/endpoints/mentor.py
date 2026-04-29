from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.responses import StreamingResponse
from app.models.mentor_schemas import ChatRequest, ChatResponse
from app.services.mentor_service import MentorService
from app.services.firebase_service import db, get_credit_balance
from app.core.auth import get_current_user
from google.cloud.firestore_v1.base_query import FieldFilter

router = APIRouter()
mentor_service = MentorService()

@router.get("/mentees")
async def list_mentees(user = Depends(get_current_user)):
    if user.get("email") != "arthursabino08@gmail.com":
        raise HTTPException(status_code=403, detail="Acesso restrito a mentores.")
    
    mentees_ref = db.collection("users_config").where(filter=FieldFilter("share_with_mentors", "==", True)).stream()
    mentees = []
    for doc in mentees_ref:
        m = doc.to_dict()
        mentees.append({
            "id": doc.id,
            "nome": m.get("nome", "Trader"),
            "email": m.get("email")
        })
    return mentees

@router.get("/credits")
async def get_my_credits(user = Depends(get_current_user)):
    user_id = user.get("uid")
    return {"credits": get_credit_balance(user_id)}

@router.get("/history")
async def get_chat_history(user = Depends(get_current_user)):
    user_id = user.get("uid")
    from app.services.firebase_service import db
    from google.cloud.firestore_v1.base_query import FieldFilter
    
    docs = db.collection("mentor_chat_history")\
             .where(filter=FieldFilter("user_id", "==", user_id))\
             .order_by("timestamp")\
             .stream()
    
    history = []
    for doc in docs:
        history.append(doc.to_dict())
    return history

@router.delete("/history")
async def clear_chat_history(user = Depends(get_current_user)):
    user_id = user.get("uid")
    from app.services.firebase_service import db
    from google.cloud.firestore_v1.base_query import FieldFilter
    
    docs = db.collection("mentor_chat_history")\
             .where(filter=FieldFilter("user_id", "==", user_id))\
             .stream()
    
    batch = db.batch()
    for doc in docs:
        batch.delete(doc.reference)
    batch.commit()
    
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
    
    # Simulação de resposta não-stream para o modelo antigo se necessário
    # mas o foco agora é a stream.
    from app.services.rag_service import get_mentor_chat_response
    result = get_mentor_chat_response(req.message, req.trade_id or "", user_id)
    
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])
    
    return ChatResponse(
        success=True,
        message=result["message"],
        credits_remaining=get_credit_balance(user_id)
    )
