from fastapi import APIRouter, Depends
from app.core.auth import get_current_user
from app.services.macro_service import get_macro_events

router = APIRouter()

@router.get("/events")
async def get_events(user = Depends(get_current_user)):
    """
    Retorna os eventos macroeconômicos de alto e médio impacto.
    """
    return get_macro_events()
