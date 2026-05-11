from fastapi import APIRouter, Depends, HTTPException, Request
from app.services.payment_service import payment_service
from app.services.firebase_service import (
    get_user_config, 
    save_user_config,
    create_user_invite,
    send_password_reset_email,
    generate_invite_link
)
from app.core.auth import get_current_user_optional
from datetime import datetime, timezone
import logging
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class PIXRequest(BaseModel):
    email: Optional[str] = None
    name: Optional[str] = None
    cpfCnpj: Optional[str] = None

class CardRequest(BaseModel):
    email: Optional[str] = None
    name: Optional[str] = None
    cpfCnpj: Optional[str] = None
    postalCode: Optional[str] = None
    phone: Optional[str] = None
    card: dict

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
            cpfCnpj = (req.cpfCnpj if req else "") or ""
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
        print(f"DEBUG: Customer ID final para cobrança: {customer_id}")
        
        if not customer_id:
            raise HTTPException(status_code=400, detail="Falha ao obter ID do cliente no Asaas.")
            
        # 2. Criar cobrança PIX (Valor fixo para o Plano Pro: R$ 97,00)
        payment = payment_service.create_pix_payment(user_id, customer_id, 97.00, email, name, cpfCnpj)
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
        logging.error(f"Erro no processamento de pagamento PIX Asaas: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/create-card")
async def create_card(
    req: CardRequest,
    current_user: Optional[dict] = Depends(get_current_user_optional)
):
    """
    Cria uma cobrança de Cartão de Crédito.
    """
    try:
        if current_user:
            user_id = current_user.get("uid")
            email = current_user.get("email")
            name = current_user.get("name", email)
            logging.info(f"Gerando CARTÃO para usuário LOGADO: {email}")
        else:
            user_id = req.email
            email = req.email
            name = req.name or email
            logging.info(f"Gerando CARTÃO para VISITANTE: {email}")

        # 1. Criar ou recuperar cliente no Asaas
        customer_id = payment_service.create_customer(user_id, email, name, req.cpfCnpj)
        print(f"DEBUG: Customer ID final (CARD): {customer_id}")

        if not customer_id:
            raise HTTPException(status_code=400, detail="Falha ao obter ID do cliente no Asaas.")
            
        # 2. Dados de faturamento do dono do cartão
        holder_info = {
            "name": name,
            "email": email,
            "cpfCnpj": req.cpfCnpj,
            "postalCode": req.postalCode,
            "phone": req.phone
        }
        
        # 3. Criar cobrança de Cartão de Crédito
        payment = payment_service.create_card_payment(
            user_id=user_id,
            customer_id=customer_id,
            amount=97.00,
            card_data=req.card,
            holder_info=holder_info
        )
        
        return {
            "payment_id": payment.get("id"),
            "status": payment.get("status"),
            "amount": 97.00
        }
    except Exception as e:
        logging.error(f"Erro no processamento de cartão Asaas: {str(e)}")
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
            # 1. Automação de Convites para Visitantes (Guest Checkout)
            # Se o externalReference (user_id) contiver '@', tratamos como email de convidado
            is_guest = "@" in user_id
            
            if is_guest:
                logging.info(f"Pagamento de VISITANTE confirmado ({user_id}). Iniciando automação de convite...")
                try:
                    # Tenta criar o convite (pré-cadastro no Firebase)
                    # O Asaas retorna o nome do cliente no campo 'customerName' (se disponível)
                    name = payment.get("customerName", "Trader Pro")
                    create_user_invite(user_id, name)
                    
                    # Dispara o e-mail de primeiro acesso (via reset password)
                    send_password_reset_email(user_id)
                    
                    # Log de depuração para validação imediata (Sandbox)
                    invite_link = generate_invite_link(user_id)
                    print(f"DEBUG: Link de convite gerado para {user_id}: {invite_link}")
                    logging.info(f"Convite enviado com sucesso para {user_id}.")
                except Exception as invite_err:
                    # Se o erro for que o usuário já existe, não tem problema, apenas prosseguimos para liberar o premium
                    if "already exists" in str(invite_err).lower():
                        logging.info(f"Usuário {user_id} já possui cadastro. Ignorando criação de convite.")
                    else:
                        logging.error(f"Erro ao gerar convite automático: {str(invite_err)}")

            # 2. Liberação do Acesso Premium
            update_data = {
                "is_premium": True,
                "subscription_date": datetime.now(timezone.utc).isoformat(),
                "plan_type": "pro",
                "last_payment_id": payment.get("id"),
                "email_vinculado": user_id if is_guest else None
            }
            
            save_user_config(user_id, update_data)
            logging.info(f"Status PREMIUM ativado para {user_id}.")
            return {"status": "success"}
            
        return {"status": "ignored"}
    except Exception as e:
        logging.error(f"Erro ao processar webhook do Asaas: {str(e)}")
        return {"status": "error", "detail": str(e)}
