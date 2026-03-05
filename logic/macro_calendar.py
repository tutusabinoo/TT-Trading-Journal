import cloudscraper
import pandas as pd
import streamlit as st
from bs4 import BeautifulSoup

@st.cache_data(ttl=3600)
def get_macro_events() -> pd.DataFrame:
    colunas_obrigatorias = ['Data', 'Horário', 'Moeda', 'Evento', 'Impacto', 'Actual', 'Estimate', 'Previous']
    events_data = []
    
    # Mapeamento para conversão de meses
    meses_map = {
        'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
        'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
    }

    try:
        scraper = cloudscraper.create_scraper(
            browser={'browser': 'chrome', 'platform': 'windows', 'mobile': False}
        )
        
        url = "https://www.forexfactory.com/calendar?week=current"
        response = scraper.get(url, timeout=15)
        
        if response.status_code != 200:
            return pd.DataFrame(columns=colunas_obrigatorias)

        soup = BeautifulSoup(response.text, 'html.parser')
        table = soup.find('table', class_='calendar__table')
        
        if not table:
            return pd.DataFrame(columns=colunas_obrigatorias)
            
        rows = table.find_all('tr', class_='calendar__row')
        
        last_date_formatted = "" 
        last_time_str = "" # Variável de memória para o horário

        for row in rows:
            try:
                # 1. Captura e conversão da Data (Persistência)
                date_td = row.find('td', class_='calendar__date')
                if date_td and date_td.text.strip():
                    raw_date = date_td.text.strip()
                    parts = raw_date.split()
                    if len(parts) >= 3:
                        mes_nome = parts[1]
                        dia_num = parts[2].zfill(2)
                        mes_num = meses_map.get(mes_nome, "01")
                        last_date_formatted = f"{dia_num}/{mes_num}"

                # 2. Captura do Horário (Persistência para evitar células vazias)
                time_td = row.find('td', class_='calendar__time')
                current_time = time_td.text.strip() if time_td else ""
                
                if current_time:
                    last_time_str = current_time # Atualiza se encontrar um novo horário
                # Se vier vazio, ele mantém o valor de last_time_str da iteração anterior

                # 3. Moeda
                curr_td = row.find('td', class_='calendar__currency')
                currency = curr_td.text.strip() if curr_td else ""
                
                if currency not in ['USD', 'EUR', 'GBP', 'BRL']:
                    continue

                # 4. Impacto
                impact = "BAIXO"
                impact_td = row.find('td', class_='calendar__impact')
                if impact_td and impact_td.find('span'):
                    cls = impact_td.find('span').get('class', [])
                    if 'icon--ff-impact-red' in cls: impact = "ALTO"
                    elif 'icon--ff-impact-ora' in cls: impact = "MÉDIO"
                
                if impact not in ['ALTO', 'MÉDIO']:
                    continue

                # 5. Dados do Evento
                event_val = row.find('td', class_='calendar__event').text.strip() or "Evento"
                actual_val = row.find('td', class_='calendar__actual').text.strip() or "-"
                estimate_val = row.find('td', class_='calendar__forecast').text.strip() or "-"
                prev_val = row.find('td', class_='calendar__previous').text.strip() or "-"

                events_data.append({
                    'Data': last_date_formatted, 
                    'Horário': last_time_str if last_time_str else "--:--",
                    'Moeda': currency,
                    'Evento': event_val,
                    'Impacto': impact,
                    'Actual': actual_val,
                    'Estimate': estimate_val,
                    'Previous': prev_val
                })
            except:
                continue
                
    except Exception:
        return pd.DataFrame(columns=colunas_obrigatorias)

    return pd.DataFrame(events_data)