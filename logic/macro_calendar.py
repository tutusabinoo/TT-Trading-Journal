import pandas as pd
import streamlit as st
import requests
import pytz
from datetime import datetime

@st.cache_data(ttl=60, show_spinner=False)
def get_macro_events() -> pd.DataFrame:
    try:
        url = "https://content.dailyfx.com/api/v1/calendar"
        # Headers fundamentais para evitar 403 básico de bots
        headers = {'User-Agent': 'Mozilla/5.0'}
        
        response = requests.get(url, headers=headers, timeout=10)
        
        if response.status_code != 200:
            return None
            
        json_data = response.json()
        data = []
        
        tz_brt = pytz.timezone('America/Sao_Paulo')
        
        for item in json_data:
            try:
                # O JSON pode estar vindo vazio em algumas chaves
                importance = str(item.get('importance', '')).lower()
                if importance not in ['high', 'medium']:
                    continue
                    
                currency = str(item.get('currency', '')).upper()
                if currency not in ['USD', 'EUR', 'GBP', 'BRL']:
                    continue
                
                impact_pt = "ALTO" if importance == 'high' else "MÉDIO"
                
                # Conversão blindada de Datas e Horas (ms -> brt)
                date_ms = item.get('date')
                dt_str = str(date_ms)
                if date_ms and str(date_ms).isdigit():
                    dt_utc = pd.to_datetime(int(date_ms), unit='ms', utc=True)
                    dt_brt = dt_utc.astimezone(tz_brt)
                    dt_str = dt_brt.strftime("%d/%m %H:%M")
                
                # Garantia de valores seguros sem explodir o DF de None
                actual = item.get('actual', '-')
                if actual is None or str(actual).strip() == '': actual = '-'
                
                forecast = item.get('forecast', '-')
                if forecast is None or str(forecast).strip() == '': forecast = '-'
                
                previous = item.get('previous', '-')
                if previous is None or str(previous).strip() == '': previous = '-'
                
                data.append({
                    'Data/Hora': dt_str,
                    'Moeda': currency,
                    'Evento': item.get('title', 'Evento Desconhecido'),
                    'Impacto': impact_pt,
                    'Actual': str(actual),
                    'Estimate': str(forecast),
                    'Previous': str(previous)
                })
            except Exception:
                continue
                
        # Retorna DataFrame vazio se filtrado, e não None
        df = pd.DataFrame(data)
        return df
        
    except Exception as e:
        return None