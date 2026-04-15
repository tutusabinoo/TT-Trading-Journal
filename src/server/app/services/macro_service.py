import requests
import pandas as pd
import pytz
from datetime import datetime
from typing import List, Dict, Any, Optional

# URL da API do Calendário Econômico (DailyFX)
CALENDAR_URL = "https://content.dailyfx.com/api/v1/calendar"

def get_macro_events() -> List[Dict[str, Any]]:
    """
    Busca eventos macroeconômicos e os formata para consumo no frontend.
    Lógica portada de logic/macro_calendar.py.
    """
    try:
        headers = {'User-Agent': 'Mozilla/5.0'}
        response = requests.get(CALENDAR_URL, headers=headers, timeout=10)
        
        if response.status_code != 200:
            return []
            
        json_data = response.json()
        data = []
        tz_brt = pytz.timezone('America/Sao_Paulo')
        
        for item in json_data:
            try:
                importance = str(item.get('importance', '')).lower()
                if importance not in ['high', 'medium']:
                    continue
                    
                currency = str(item.get('currency', '')).upper()
                if currency not in ['USD', 'EUR', 'GBP', 'BRL']:
                    continue
                
                impact_pt = "ALTO" if importance == 'high' else "MÉDIO"
                
                # Conversão de Datas (ms -> BRT)
                date_ms = item.get('date')
                dt_str = "-"
                if date_ms and str(date_ms).isdigit():
                    dt_utc = pd.to_datetime(int(date_ms), unit='ms', utc=True)
                    dt_brt = dt_utc.astimezone(tz_brt)
                    dt_str = dt_brt.strftime("%d/%m %H:%M")
                
                data.append({
                    'data_hora': dt_str,
                    'moeda': currency,
                    'evento': item.get('title', 'Evento Desconhecido'),
                    'impacto': impact_pt,
                    'valor_atual': str(item.get('actual', '-')),
                    'valor_estimado': str(item.get('forecast', '-')),
                    'valor_anterior': str(item.get('previous', '-'))
                })
            except Exception:
                continue
                
        return data
        
    except Exception as e:
        print(f"Erro ao buscar eventos macro: {e}")
        return []
