from fastapi import APIRouter, HTTPException, Depends, status
from app.models.mentor_schemas import ChatRequest, ChatResponse
from app.services.rag_service import get_mentor_chat_response
from app.services.firebase_service import db
from app.services.dashboard_service import get_dashboard_summary
from google.cloud.firestore_v1.base_query import FieldFilter


from app.core.auth import get_current_user

router = APIRouter()

@router.get("/mentees")
async def list_mentees(user = Depends(get_current_user)):
    # Simples verificação de admin (poderia ser mais robusta)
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

@router.get("/mentees/{mentee_id}/summary")
async def get_mentee_summary(mentee_id: str, user = Depends(get_current_user)):
    if user.get("email") != "arthursabino08@gmail.com":
        raise HTTPException(status_code=403, detail="Acesso restrito a mentores.")
    
    # Busca o resumo usando o dashboard_service
    summary = get_dashboard_summary(mentee_id)
    return summary

