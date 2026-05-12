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
            
        # 2. Definir Preço e Descrição por Plano
        plan_type = req.plan if hasattr(req, 'plan') else payload.get("plan", "individual")
        if plan_type == "mentor":
            amount = 500.00
            plan_name = "Plano Mentor"
        else:
            amount = 50.00
            plan_name = "Plano Individual"
            
        # 3. Criar cobrança PIX
        payment = payment_service.create_pix_payment(user_id, customer_id, amount, email, name, cpfCnpj, plan_name=plan_name)
        payment_id = payment.get("id")
        
        # 3. Gerar QR Code e Payload
        qr_data = payment_service.get_pix_qrcode(payment_id)
        
        return {
            "payment_id": payment_id,
            "encodedImage": qr_data.get("encodedImage"),
            "payload": qr_data.get("payload"),
            "amount": amount,
            "plan_name": plan_name,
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
            
        # 2. Definir Preço e Descrição por Plano
        plan_type = req.plan if hasattr(req, 'plan') else "individual"
        if plan_type == "mentor":
            amount = 500.00
            plan_name = "Plano Mentor"
        else:
            amount = 50.00
            plan_name = "Plano Individual"
        
        # 3. Criar cobrança de Cartão de Crédito
        payment = payment_service.create_card_payment(
            user_id=user_id,
            customer_id=customer_id,
            amount=amount,
            card_data=req.card,
            holder_info={
                "name": name,
                "email": email,
                "cpfCnpj": req.cpfCnpj,
                "postalCode": req.postalCode,
                "phone": req.phone
            },
            plan_name=plan_name
        )
        
        return {
            "payment_id": payment.get("id"),
            "status": payment.get("status"),
            "amount": amount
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
            logging.info(f"Fase 1: Evento de pagamento confirmado identificado para {user_id}")
            
            # 1. Automação de Convites para Visitantes (Guest Checkout)
            is_guest = "@" in user_id
            logging.info(f"Fase 1: Verificação de tipo de usuário - is_guest={is_guest}")
            
            if is_guest:
                logging.info(f"Fase 1: Iniciando fluxo de automação para convidado {user_id}")
                try:
                    # Tenta criar o convite (pré-cadastro no Firebase)
                    name = payment.get("customerName", "Trader Pro")
                    logging.info(f"Fase 1: Tentando criar convite (create_user_invite) para {user_id} ({name})")
                    create_user_invite(user_id, name)
                    logging.info("Fase 1: Usuário criado com sucesso no Firebase Auth.")
                    
                    # Dispara o e-mail de primeiro acesso (via reset password)
                    logging.info(f"Fase 1: Solicitando disparo de e-mail de reset via Client SDK para {user_id}")
                    send_password_reset_email(user_id)
                    logging.info("Fase 1: Solicitação de e-mail concluída (verificar logs do firebase_service para resposta da API).")
                    
                    # Log de depuração para validação imediata (Sandbox)
                    invite_link = generate_invite_link(user_id)
                    print(f"DEBUG FINAL (VPS): Link de recuperação para {user_id}: {invite_link}")
                    logging.info(f"Convite enviado com sucesso para {user_id}.")
                except Exception as invite_err:
                    err_msg = str(invite_err).lower()
                    if "already exists" in err_msg:
                        logging.info(f"Fase 1: Usuário {user_id} já possui cadastro. Ignorando criação/convite.")
                    else:
                        logging.error(f"Fase 1: Erro CRÍTICO no fluxo de convite: {str(invite_err)}")
            else:
                logging.info(f"Fase 1: Usuário {user_id} identificado como CLIENTE CADASTRADO (UID). Pulando fluxo de convite/email.")

            # 2. Liberação do Acesso Premium
            logging.info(f"Fase 2: Atualizando Firestore (is_premium=True) para {user_id}")
            update_data = {
                "is_premium": True,
                "subscription_date": datetime.now(timezone.utc).isoformat(),
                "plan_type": "pro",
                "last_payment_id": payment.get("id"),
                "email_vinculado": user_id if is_guest else None
            }
            
            save_user_config(user_id, update_data)
            logging.info(f"Fase 2: Firestore atualizado com sucesso para {user_id}.")
            return {"status": "success"}
            
        return {"status": "ignored"}
    except Exception as e:
        logging.error(f"Erro ao processar webhook do Asaas: {str(e)}")
        return {"status": "error", "detail": str(e)}
