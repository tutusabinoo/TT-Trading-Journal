import time
import hmac
import hashlib
import requests
import logging
from datetime import datetime
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

class BybitService:
    def __init__(self, api_key: str, api_secret: str):
        self.api_key = api_key.strip()
        self.api_secret = api_secret.strip()
        self.recv_window = "20000"
        self.time_offset = 0
        
        # Detecção de Testnet / Demo
        key_lower = self.api_key.lower()
        if "test" in key_lower or len(self.api_key) < 15:
            self.BASE_URL = "https://api-testnet.bybit.com"
            logger.info(f"MODO TESTNET: {self.BASE_URL}")
        elif "demo" in key_lower:
            self.BASE_URL = "https://api-demo.bybit.com"
            logger.info(f"MODO DEMO: {self.BASE_URL}")
        else:
            self.BASE_URL = "https://api.bybit.com"
            logger.info(f"MODO MAINNET: {self.BASE_URL}")
            
        self._sync_time()

    def _sync_time(self):
        """Busca o tempo do servidor da Bybit e calcula o offset local."""
        try:
            response = requests.get(f"{self.BASE_URL}/v5/market/time", timeout=5)
            server_time = int(response.json().get("result", {}).get("timeNano", 0)) // 1_000_000
            local_time = int(time.time() * 1000)
            self.time_offset = server_time - local_time
            logger.info(f"Relógio Bybit Sincronizado. Offset: {self.time_offset}ms")
        except Exception as e:
            logger.error(f"Falha ao sincronizar tempo com Bybit: {e}")

    def _get_adjusted_timestamp(self) -> str:
        """Retorna o timestamp local ajustado pelo offset do servidor."""
        return str(int(time.time() * 1000) + self.time_offset)

    def _generate_signature(self, timestamp: str, params_str: str) -> str:
        """
        Bybit V5 Signature: timestamp + api_key + recv_window + params_str
        """
        signature_base = timestamp + self.api_key + self.recv_window + params_str
        logger.debug(f"BYBIT SIGNATURE BASE: {signature_base}")
        
        return hmac.new(
            self.api_secret.encode("utf-8"), 
            signature_base.encode("utf-8"), 
            hashlib.sha256
        ).hexdigest()

    def _get_headers(self, timestamp: str, signature: str) -> Dict[str, str]:
        return {
            "X-BAPI-API-KEY": self.api_key,
            "X-BAPI-SIGN": signature,
            "X-BAPI-TIMESTAMP": timestamp,
            "X-BAPI-RECV-WINDOW": self.recv_window,
            "Content-Type": "application/json"
        }

    def fetch_executions(self, category: str = "linear", symbol: Optional[str] = None, startTime: Optional[int] = None, endTime: Optional[int] = None, limit: int = 50) -> List[Dict[str, Any]]:
        """
        Busca histórico de execuções (fills) usando o endpoint GET /v5/execution/list
        """
        endpoint = "/v5/execution/list"
        timestamp = self._get_adjusted_timestamp()
        
        params = {
            "category": category,
            "limit": limit
        }
        if symbol:
            params["symbol"] = symbol
        if startTime:
            params["startTime"] = startTime
        if endTime:
            params["endTime"] = endTime

        # Sort params by key to ensure consistent string for signature
        query_str = "&".join([f"{k}={v}" for k, v in sorted(params.items())])
        signature = self._generate_signature(timestamp, query_str)
        headers = self._get_headers(timestamp, signature)

        url = f"{self.BASE_URL}{endpoint}?{query_str}"
        logger.debug(f"BYBIT GET URL: {url}")
        
        try:
            response = requests.get(url, headers=headers)
            logger.debug(f"BYBIT RESPONSE HEADERS: {response.headers}")
            data = response.json()
            
            if data.get("retCode") != 0:
                msg = f"Erro Bybit API: {data.get('retMsg')} (Code: {data.get('retCode')})"
                logger.error(f"{msg} | Signature Base: {timestamp}{self.api_key}{self.recv_window}{query_str}")
                raise Exception(msg)
            
            return data.get("result", {}).get("list", [])
        except Exception as e:
            logger.error(f"Erro ao buscar execuções na Bybit: {str(e)}")
            raise e

    def fetch_subaccounts(self) -> List[Dict[str, Any]]:
        """
        Lista as subaccounts via GET /v5/user/query-submembers
        """
        endpoint = "/v5/user/query-submembers"
        timestamp = self._get_adjusted_timestamp()
        
        signature = self._generate_signature(timestamp, "")
        headers = self._get_headers(timestamp, signature)

        url = f"{self.BASE_URL}{endpoint}"
        
        try:
            response = requests.get(url, headers=headers)
            data = response.json()
            
            if data.get("retCode") != 0:
                msg = f"Erro Bybit API (Subaccounts): {data.get('retMsg')}"
                logger.error(msg)
                raise Exception(msg)
            
            return data.get("result", {}).get("subMembers", [])
        except Exception as e:
            logger.error(f"Erro ao buscar subaccounts na Bybit: {str(e)}")
            raise e

    def normalize_trade(self, exec_data: Dict[str, Any], base_risk_usd: float = 100.0) -> Dict[str, Any]:
        """
        Converte dados da Bybit para o schema do TT Trading Journal.
        Note: /v5/execution/list retorna FILLS individuais. 
        Se quisermos trades fechados com PnL, precisaríamos de /v5/position/closed-pnl.
        Mas seguiremos o pedido do usuário para normalizar os campos de execuções.
        """
        # Data de execução
        exec_time_ms = int(exec_data.get("execTime", 0))
        dt_object = datetime.fromtimestamp(exec_time_ms / 1000.0)
        
        # Lógica de side
        side = exec_data.get("side", "Buy")
        tipo = "Long" if side == "Buy" else "Short"
        
        # PnL e Fees (Bybit execFee é negativo se pago, positivo se recebido como rebate)
        exec_fee = float(exec_data.get("execFee", 0))
        
        # O PnL em execuções individuais da Bybit V5 é retornado apenas em closing trades
        # No endpoint execution/list, o campo closedSize indica se a execução fechou uma posição.
        closed_pnl = float(exec_data.get("closedPnl", 0))
        
        # Calculamos o resultado em R (baseado no risco do usuário)
        resultado_r = 0.0
        if base_risk_usd > 0:
            resultado_r = closed_pnl / base_risk_usd

        return {
            "data": dt_object.isoformat(),
            "ativo": exec_data.get("symbol", ""),
            "tipo": tipo,
            "pnl_bruto": closed_pnl,
            "taxas_fees": abs(exec_fee),
            "resultado_r": round(resultado_r, 2),
            "exec_price": float(exec_data.get("execPrice", 0)),
            "exec_qty": float(exec_data.get("execQty", 0)),
            "closed_size": float(exec_data.get("closedSize", 0)),
            "setup": "Importado via API",
            "import_source": "Bybit V5",
            "exec_id": exec_data.get("execId", "")
        }

    def sync_trades(self, user_id: str, sub_account_id: str, startTime: Optional[int] = None, endTime: Optional[int] = None, base_risk_usd: float = 100.0) -> int:
        """
        Executa o fluxo completo: busca, normaliza e salva no Firestore.
        """
        from app.services.firebase_service import save_trade, check_trade_exists
        
        # Se houver startTime mas não endTime, busque até agora
        if startTime and not endTime:
            endTime = int(time.time() * 1000)
        
        executions = self.fetch_executions(startTime=startTime, endTime=endTime)
        
        count = 0
        for exec_item in executions:
            exec_id = exec_item.get("execId")
            
            # 1. Verificar se já existe para evitar duplicidade
            if exec_id and check_trade_exists(user_id, sub_account_id, exec_id):
                continue

            # 2. Apenas importamos execuções que fecharam posições (têm PnL realizado)
            if float(exec_item.get("closedPnl", 0)) != 0:
                normalized = self.normalize_trade(exec_item, base_risk_usd)
                normalized["conta_id"] = sub_account_id
                save_trade(user_id, normalized)
                count += 1
                
        return count
