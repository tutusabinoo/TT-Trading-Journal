import streamlit as st
import requests

@st.cache_data(ttl=300)
def get_crypto_price(ticker: str, currency: str = 'USDT') -> float:
    """Busca a cotação atual do par na KuCoin. Retorna o preço em float, ou 1.0 em caso de erro/invalidez."""
    if not ticker:
        return 1.0
        
    symbol = f"{ticker.upper()}-{currency.upper()}"
    url = f"https://api.kucoin.com/api/v1/market/orderbook/level1?symbol={symbol}"
    
    try:
        response = requests.get(url, timeout=5)
        response.raise_for_status()
        data = response.json()
        
        if data.get("code") == "200000" and data.get("data"):
            price_str = data["data"].get("price")
            if price_str:
                return float(price_str)
                
        # Fallback para Stablecoins se usuário pedir USDC-USDT ou moedas fakes
        # Mas vamos retornar o padrão 1.0 em vez de estourar erro pra não quebrar UI
        return 1.0
    except Exception as e:
        print(f"Erro ao buscar preço {symbol} KuCoin: {e}")
        return 1.0
