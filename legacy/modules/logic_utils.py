import pandas as pd
import io
import time
import urllib.parse
import base64
import requests
from datetime import date, datetime
from cryptography.hazmat.primitives.asymmetric import ed25519
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry


def _normalize_csv_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Normaliza nomes: lowercase, sem espaços extras, espaços -> underscore."""
    df = df.copy()
    new_cols = []
    for c in df.columns:
        s = str(c).strip().lower().replace(" ", "_")
        new_cols.append(s)
    df.columns = new_cols
    return df


def _parse_datetime_iso(val):
    """Converte ISO (ex: 2026-02-23T00:27:38) para date. Retorna (date, opened_at_iso_str)."""
    if pd.isna(val) or val is None or val == "":
        return None, None
    opened_str = str(val).strip()
    try:
        dt = pd.to_datetime(val)
        d = dt.date() if hasattr(dt, "date") else date(dt.year, dt.month, dt.day)
        return d, opened_str
    except Exception:
        return None, opened_str


def _parse_csv_trades(uploaded_file, valor_risco_conta_ativa: float) -> list[dict]:
    try:
        content = uploaded_file.getvalue().decode('utf-8')
        lines = content.split('\n')
        # Limpar cada linha do ; desnecessário do Backpack/Hyperliquid e ignorar linhas vazias
        cleaned_lines = [line.split(';')[0].strip() for line in lines if line.strip()]
        cleaned_csv = '\n'.join(cleaned_lines)
        
        # Leitura limpa
        df = pd.read_csv(io.StringIO(cleaned_csv), sep=',')
    except Exception as e:
        raise ValueError(f"Erro ao ler CSV: {e}")

    df = _normalize_csv_columns(df)
    
    # Remove linhas onde as colunas essenciais estão vazias
    if 'market_symbol' not in df.columns or 'cumulative_pnl_realized' not in df.columns:
        raise ValueError("O CSV não possui as colunas obrigatórias 'market_symbol' ou 'cumulative_pnl_realized'.")
        
    df = df.dropna(subset=['market_symbol', 'cumulative_pnl_realized'])
    
    rows = []
    for _, r in df.iterrows():
        # Pega o ativo, limpa e remove o sufixo _USDC_PERP
        ativo_raw = str(r.get("market_symbol", "")).strip().upper()
        if not ativo_raw or ativo_raw == "NAN" or ativo_raw == "":
            continue
            
        ativo = ativo_raw.replace("_USDC_PERP", "")

        # Pega os valores financeiros convertendo para float com segurança
        try:
            pnl = float(r.get("cumulative_pnl_realized", 0))
            fees = float(r.get("total_trading_fees", 0))
        except (ValueError, TypeError):
            continue # Pula a linha se não conseguir converter número

        lucro_liquido = pnl - fees

        # Cálculo do R (evitando divisão por zero ou NaN) utilizando o valor_risco da conta ativa importada
        if valor_risco_conta_ativa > 0:
            resultado_r = lucro_liquido / valor_risco_conta_ativa
        else:
            resultado_r = 0.0
            
        if pd.isna(resultado_r):
            resultado_r = 0.0

        # Mapeamento do tipo (Long/Short) baseado no max_net_quantity_direction
        direction = str(r.get("max_net_quantity_direction")).strip()
        tipo = "Short" if direction in ("-1", "-1.0") else "Long"

        # Data usando closed_at (conforme requisito)
        data_val_raw = r.get("closed_at")
        if pd.isna(data_val_raw) or data_val_raw == "" or data_val_raw is None:
            # Tenta pegar open_at como fallback caso não haja closed_at
            data_val_raw = r.get("opened_at")
            
        try:
            # Força conversão de datas garantindo que é string primeiro
            dt = pd.to_datetime(str(data_val_raw), errors='coerce')
            if pd.isna(dt):
                continue
            data_val = dt.date()
            opened_at_iso = dt.isoformat()
        except:
            continue

        rows.append({
            "ativo": ativo,
            "data": data_val,
            "opened_at_iso": opened_at_iso,
            "tipo": tipo,
            "setup": None,
            "resultado_r": float(resultado_r),
            "status_be": "BE" if -0.2 <= resultado_r <= 0.2 else None,
            "importado_csv": 1,
            "resultado_financeiro": float(lucro_liquido),
            "mae": 0.0,
            "mfe": 0.0,
            "sentimento": None,
            "checklist_score": 0
        })
    return rows


def _fetch_backpack_fills(api_key: str, api_secret: str, limit: int = 10) -> list[dict]:
    # Alterado para 'orders' para testes de rede mais leves que 'fills'
    url = "https://api.backpack.exchange/wapi/v1/history/orders"
    
    # Gerações locais rigorosas
    timestamp = int(time.time() * 1000)
    window = 60000  # Janela de 60 segundos para evitar expiração por delay ou clock offset
    
    query_params = {"limit": limit}
    
    # Backpack necessita dos params ordenados alfabeticamente ou string vazia
    if query_params:
        query_string = urllib.parse.urlencode(sorted(query_params.items()))
    else:
        query_string = ""
    
    # Payload rigoroso pela doc: instruction + params + timestamp + window
    # Se params é vazio, fica &timestamp=...
    if query_string:
        signing_string = f"instruction=orderHistoryQueryAll&{query_string}&timestamp={timestamp}&window={window}"
    else:
        signing_string = f"instruction=orderHistoryQueryAll&timestamp={timestamp}&window={window}"
    
    try:
        # A Secret *é* uma string Base64. Descodificamos para Bytes brutos de private key!
        private_key_bytes = base64.b64decode(api_secret.strip())
        private_key = ed25519.Ed25519PrivateKey.from_private_bytes(private_key_bytes)
        
        # O Payload tem de ser encoded em UTF-8 antes de assinar em raw bytes
        signature = private_key.sign(signing_string.encode('utf-8'))
        
        # A API recebe a assinatura em formato Base64 de volta
        signature_b64 = base64.b64encode(signature).decode('utf-8')
    except Exception as e:
        raise ValueError(f"Credenciais inválidas ou erro criptográfico na Secret: {str(e)}")
        
    headers = {
        "X-API-Key": api_key,
        "X-Signature": signature_b64,
        "X-Timestamp": str(timestamp),
        "X-Window": str(window),
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
    
    session = requests.Session()
    retry = Retry(
        total=3,          # Tentativas totais
        backoff_factor=1, # Espera 1s, 2s, 4s...
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=["GET"]
    )
    # Forçar Adaptador HTTP moderno / Pool sizing para evitar TCP resets
    adapter = HTTPAdapter(max_retries=retry, pool_connections=10, pool_maxsize=10)
    session.mount("https://", adapter)
    session.headers.update(headers)
    
    try:
        response = session.get(url, params=query_params, timeout=30)
    except requests.exceptions.ConnectionError:
        raise ValueError("A conexão com a Backpack falhou ou foi rejeitada. O servidor pode estar bloqueando a requisição, aguarde alguns segundos e tente novamente.")
    except requests.exceptions.Timeout:
        raise ValueError("A requisição demorou muito a responder (Timeout). Tente novamente mais tarde.")

    if response.status_code != 200:
        raise ValueError(f"HTTP {response.status_code}: {response.text}")
        
    return response.json()
