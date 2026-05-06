from fastapi import APIRouter, Depends, HTTPException, Request
from app.services.payment_service import payment_service
from app.services.firebase_service import get_user_config, save_user_config
from app.core.auth import get_current_user_optional
from datetime import datetime, timezone
import logging
from pydantic import BaseModel, EmailStr
from typing import Optional

router = APIRouter()

class PIXRequest(BaseModel):
    email: Optional[EmailStr] = None
    name: Optional[str] = None
    cpfCnpj: Optional[str] = None

@router.post("/create-pix")
async def create_pix(
    req: Optional[PIXRequest] = None,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """
    Cria uma cobrança PIX. 
    Funciona para usuários logados (usa UID) ou visitantes (usa Email).
    """
    try:
        if current_user:
            user_id = current_user.get("uid")
            email = current_user.get("email")
            name = current_user.get("name", email)
            logging.info(f"Gerando PIX para usuário LOGADO: {email} (UID: {user_id})")
        elif req and req.email:
            user_id = req.email  # Fallback: usa o email como referência externa
            email = req.email
            name = req.name or email
            cpfCnpj = req.cpfCnpj or ""
            logging.info(f"Gerando PIX para VISITANTE: {email}")
        else:
            raise HTTPException(status_code=400, detail="Identificação necessária. Informe seu email.")

        # 1. Criar ou recuperar cliente no Asaas
        customer_id = payment_service.create_customer(user_id, email, name, cpfCnpj)
        
        # 2. Criar cobrança PIX (Valor fixo para o Plano Pro: R$ 97,00)
        payment = payment_service.create_pix_payment(user_id, customer_id, 97.00)
        payment_id = payment.get("id")
        
        # 3. Gerar QR Code e Payload
        qr_data = payment_service.get_pix_qrcode(payment_id)
        
        return {
            "payment_id": payment_id,
            "encodedImage": qr_data.get("encodedImage"),
            "payload": qr_data.get("payload"),
            "amount": 97.00,
            "status": payment.get("status"),
            "customer_id": customer_id
        }
    except Exception as e:
        logging.error(f"Erro no processamento de pagamento Asaas: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/webhook/asaas")
async def asaas_webhook(request: Request):
    """
    Webhook para recebimento de notificações do Asaas.
    """
    try:
        data = await request.json()
        event = data.get("event")
        payment = data.get("payment", {})
        user_id = payment.get("externalReference")
        
        logging.info(f"Webhook Asaas recebido: Evento={event}, UserID={user_id}")
        
        if event in ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"] and user_id:
            # Atualizar o status do usuário para Premium no Firestore
            update_data = {
                "is_premium": True,
                "subscription_date": datetime.now(timezone.utc).isoformat(),
                "plan_type": "pro",
                "last_payment_id": payment.get("id"),
                "email_vinculado": user_id if "@" in user_id else None # Se for email, salva como vinculo
            }
            save_user_config(user_id, update_data)
            logging.info(f"Acesso PREMIUM liberado para {user_id}.")
            return {"status": "success"}
            
        return {"status": "ignored"}
    except Exception as e:
        logging.error(f"Erro ao processar webhook do Asaas: {str(e)}")
        return {"status": "error", "detail": str(e)}
