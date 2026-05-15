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
    def create_customer(user_id: str, email: str, name: str = "", cpfCnpj: str = "", force_new: bool = False):
        # 1. Verificar se já temos o ID salvo no nosso banco (Firestore)
        if not force_new:
            config = get_user_config(user_id)
            customer_id = None
            if config:
                customer_id = config.get("asaas_customer_id")
            
            if customer_id:
                print(f'DEBUG: Customer ID recuperado de [FIRESTORE]: {customer_id}')
                # Atualizar CPF/CNPJ se necessário
                if cpfCnpj:
                    logging.info(f"Atualizando dados do cliente {customer_id} no Asaas.")
                    requests.post(f"{settings.ASAAS_URL}/customers/{customer_id}", json={"cpfCnpj": cpfCnpj}, headers=PaymentService._get_headers())
                return customer_id
        else:
            logging.warning(f"AUTO-CORREÇÃO: Forçando criação de novo cliente para {email} (ID anterior era inválido).")
        
        # 2. Tentar criar no Asaas
        payload = {
            "name": name or email,
            "email": email,
            "externalReference": user_id,
            "cpfCnpj": cpfCnpj
        }
        
        logging.info(f"Tentando criar cliente no Asaas: {email}")
        response = requests.post(f"{settings.ASAAS_URL}/customers", json=payload, headers=PaymentService._get_headers())
        
        if response.status_code == 200:
            customer_data = response.json()
            customer_id = customer_data.get("id")
            print(f'DEBUG: Customer ID recuperado de [API_ASAAS_CRIACAO]: {customer_id}')
            # Salvar no nosso banco para futuras cobranças
            save_user_config(user_id, {"asaas_customer_id": customer_id})
            return customer_id
        
        # 3. Se deu erro, verificar se é porque o cliente JÁ EXISTE (email duplicado)
        if response.status_code == 400:
            try:
                res_data = response.json()
                error_msg = res_data.get("errors", [{}])[0].get("description", "")
                if "já existe" in error_msg.lower() or "duplicado" in error_msg.lower():
                    logging.info(f"Cliente {email} já existe no Asaas. Buscando ID...")
                    # Buscar cliente pelo email
                    search_res = requests.get(f"{settings.ASAAS_URL}/customers?email={email}", headers=PaymentService._get_headers())
                    if search_res.status_code == 200:
                        data = search_res.json().get("data", [])
                        if data:
                            customer_id = data[0].get("id")
                            if customer_id:
                                print(f'DEBUG: Customer ID recuperado de [API_ASAAS_BUSCA]: {customer_id}')
                                # Tenta atualizar o CPF/CNPJ se tivermos um novo, para garantir que a cobrança não falhe
                                if cpfCnpj:
                                    try:
                                        logging.info(f"Atualizando CPF do cliente existente {customer_id}")
                                        requests.post(f"{settings.ASAAS_URL}/customers/{customer_id}", json={"cpfCnpj": cpfCnpj}, headers=PaymentService._get_headers())
                                    except Exception as update_err:
                                        logging.error(f"Falha ao atualizar CPF do cliente existente: {str(update_err)}")

                                # Salvar o ID encontrado para evitar buscas futuras
                                save_user_config(user_id, {"asaas_customer_id": customer_id})
                                return customer_id
                    
                    logging.error(f"Cliente reportado como existente, mas busca por email falhou: {search_res.text}")
            except Exception as e:
                logging.error(f"Erro ao tentar recuperar cliente existente: {str(e)}")
        
        error_detail = response.text
        try:
            error_detail = response.json().get("errors", [{}])[0].get("description", response.text)
        except: pass
        
        raise Exception(f"Falha ao obter ID do cliente no Asaas: {error_detail}")

    @staticmethod
    def create_pix_payment(user_id: str, customer_id: str, amount: float, email: str = None, name: str = None, cpfCnpj: str = None):
        payload = {
            "customer": customer_id,
            "billingType": "PIX",
            "value": amount,
            "dueDate": (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
            "externalReference": user_id,
            "description": f"Assinatura TT Terminal - {payload.get('plan_name', 'Plano Pro')}"
        }
        
        logging.info(f"DEBUG: Payload enviado para Asaas (PIX): {payload}")
        response = requests.post(f"{settings.ASAAS_URL}/payments", json=payload, headers=PaymentService._get_headers())
        
        # Log da resposta bruta para depuração
        try:
            res_json = response.json()
            logging.info(f"Resposta bruta Asaas (Criação de PIX): {res_json}")
            if response.status_code == 200:
                print(f"DEBUG: Cobrança confirmada no Asaas. ID: {res_json.get('id')}, BillingType: {res_json.get('billingType')}")
        except:
            logging.error(f"Não foi possível parsear a resposta do Asaas: {response.text}")

        if response.status_code == 200:
            actual_type = res_json.get("billingType")
            if actual_type != "PIX":
                logging.error(f"ERRO CRÍTICO: Cobrança {res_json.get('id')} criada como {actual_type}, mas esperávamos PIX!")
            return res_json
        else:
            print(f'ERRO DETALHADO ASAAS (Status {response.status_code}): {response.text}')
            error_detail = response.text
            try:
                res_data = response.json()
                errors = res_data.get("errors", [{}])
                error_code = errors[0].get("code", "")
                error_detail = errors[0].get("description", response.text)
                
                # Lógica de Auto-Correção: Se o cliente for inválido/inexistente
                if "invalid_customer" in error_code or "cliente inexistente" in error_detail.lower() or "customer inválido" in error_detail.lower():
                    logging.warning(f"ID {customer_id} rejeitado pelo Asaas. Limpando banco e tentando novo cadastro.")
                    # 1. Limpa o ID inválido do Firestore
                    save_user_config(user_id, {"asaas_customer_id": None})
                    # 2. Cria um novo cliente forçado
                    if email:
                        new_id = PaymentService.create_customer(user_id, email, name, cpfCnpj, force_new=True)
                        # 3. Tenta gerar o pagamento novamente com o novo ID
                        return PaymentService.create_pix_payment(user_id, new_id, amount, email, name, cpfCnpj)
            except Exception as e:
                logging.error(f"Falha na auto-correção de pagamento: {str(e)}")

            logging.error(f"Erro ao criar pagamento PIX no Asaas: {error_detail}")
            raise Exception(f"Erro ao criar pagamento PIX no Asaas: {error_detail}")

    @staticmethod
    def create_card_payment(user_id: str, customer_id: str, amount: float, card_data: dict, holder_info: dict):
        """
        Cria uma cobrança de Cartão de Crédito.
        """
        payload = {
            "customer": customer_id,
            "billingType": "CREDIT_CARD",
            "value": amount,
            "dueDate": datetime.now().strftime("%Y-%m-%d"),
            "externalReference": user_id,
            "description": f"Assinatura TT Terminal - {plan_name}",
            "creditCard": {
                "holderName": card_data.get("holderName"),
                "number": card_data.get("number"),
                "expiryMonth": card_data.get("expiryMonth"),
                "expiryYear": card_data.get("expiryYear"),
                "cvv": card_data.get("cvv")
            },
            "creditCardHolderInfo": {
                "name": holder_info.get("name"),
                "email": holder_info.get("email"),
                "cpfCnpj": holder_info.get("cpfCnpj"),
                "postalCode": holder_info.get("postalCode"),
                "addressNumber": holder_info.get("addressNumber", "SN"),
                "phone": holder_info.get("phone")
            }
        }
        
        logging.info(f"Enviando solicitação de CARTÃO para Asaas (Omitindo dados sensíveis)")
        response = requests.post(f"{settings.ASAAS_URL}/payments", json=payload, headers=PaymentService._get_headers())
        
        try:
            res_json = response.json()
            logging.info(f"Resposta bruta Asaas (Cartão): {res_json}")
        except:
            logging.error(f"Não foi possível parsear a resposta do Asaas: {response.text}")

        if response.status_code == 200:
            return response.json()
        else:
            print(f'ERRO DETALHADO ASAAS (Status {response.status_code}): {response.text}')
            error_detail = response.text
            try:
                res_data = response.json()
                errors = res_data.get("errors", [{}])
                error_code = errors[0].get("code", "")
                error_detail = errors[0].get("description", response.text)
                
                # Lógica de Auto-Correção
                if "invalid_customer" in error_code or "cliente inexistente" in error_detail.lower() or "customer inválido" in error_detail.lower():
                    logging.warning(f"ID {customer_id} rejeitado pelo Asaas (Cartão). Limpando banco e tentando novo cadastro.")
                    save_user_config(user_id, {"asaas_customer_id": None})
                    
                    email = holder_info.get("email")
                    name = holder_info.get("name")
                    cpfCnpj = holder_info.get("cpfCnpj")
                    
                    if email:
                        new_id = PaymentService.create_customer(user_id, email, name, cpfCnpj, force_new=True)
                        return PaymentService.create_card_payment(user_id, new_id, amount, card_data, holder_info)
            except Exception as e:
                logging.error(f"Falha na auto-correção de pagamento cartão: {str(e)}")

            logging.error(f"Erro ao criar pagamento Cartão no Asaas: {error_detail}")
            raise Exception(f"Erro ao criar pagamento Cartão no Asaas: {error_detail}")

    @staticmethod
    def get_pix_qrcode(payment_id: str):
        response = requests.get(f"{settings.ASAAS_URL}/payments/{payment_id}/pixQrCode", headers=PaymentService._get_headers())
        if response.status_code == 200:
            return response.json()
        else:
            raise Exception(f"Erro ao buscar QR Code PIX: {response.text}")

payment_service = PaymentService()
