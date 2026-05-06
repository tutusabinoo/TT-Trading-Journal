import requests
import logging
from app.core.config import settings
from app.services.firebase_service import get_user_config, save_user_config
from datetime import datetime, timedelta

class PaymentService:
    @staticmethod
    def _get_headers():
        return {
            "access_token": settings.ASAAS_API_KEY,
            "Content-Type": "application/json"
        }

    @staticmethod
    def create_customer(user_id: str, email: str, name: str = "", cpfCnpj: str = ""):
        config = get_user_config(user_id)
        customer_id = config.get("asaas_customer_id") if config else None
        
        if customer_id:
            # Se já temos o cliente mas recebemos um CPF agora, vamos atualizar no Asaas
            if cpfCnpj:
                logging.info(f"Atualizando CPF/CNPJ do cliente {customer_id} no Asaas.")
                requests.post(f"{settings.ASAAS_URL}/customers/{customer_id}", json={"cpfCnpj": cpfCnpj}, headers=PaymentService._get_headers())
            return customer_id
        
        # Create in Asaas
        payload = {
            "name": name or email,
            "email": email,
            "externalReference": user_id,
            "cpfCnpj": cpfCnpj
        }
        
        response = requests.post(f"{settings.ASAAS_URL}/customers", json=payload, headers=PaymentService._get_headers())
        if response.status_code == 200:
            customer_data = response.json()
            customer_id = customer_data.get("id")
            save_user_config(user_id, {"asaas_customer_id": customer_id})
            return customer_id
        else:
            raise Exception(f"Erro ao criar cliente no Asaas: {response.text}")

    @staticmethod
    def create_pix_payment(user_id: str, customer_id: str, amount: float):
        payload = {
            "customer": customer_id,
            "billingType": "PIX",
            "value": amount,
            "dueDate": (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
            "externalReference": user_id,
            "description": "Assinatura TT Terminal - Plano Pro"
        }
        
        logging.info(f"Enviando solicitação de pagamento para Asaas: {payload}")
        response = requests.post(f"{settings.ASAAS_URL}/payments", json=payload, headers=PaymentService._get_headers())
        
        # Log da resposta bruta para depuração
        try:
            res_json = response.json()
            logging.info(f"Resposta bruta Asaas (Criação de Pagamento): {res_json}")
        except:
            logging.error(f"Não foi possível parsear a resposta do Asaas: {response.text}")

        if response.status_code == 200:
            return response.json()
        else:
            error_detail = response.text
            try:
                error_detail = response.json().get("errors", [{}])[0].get("description", response.text)
            except: pass
            raise Exception(f"Erro ao criar pagamento PIX no Asaas: {error_detail}")

    @staticmethod
    def get_pix_qrcode(payment_id: str):
        response = requests.get(f"{settings.ASAAS_URL}/payments/{payment_id}/pixQrCode", headers=PaymentService._get_headers())
        if response.status_code == 200:
            return response.json()
        else:
            raise Exception(f"Erro ao buscar QR Code PIX: {response.text}")

payment_service = PaymentService()
