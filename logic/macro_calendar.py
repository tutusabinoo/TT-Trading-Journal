import cloudscraper
import pandas as pd
import streamlit as st
from bs4 import BeautifulSoup

@st.cache_data(ttl=60, show_spinner=False)
def get_macro_events() -> pd.DataFrame:
    try:
        scraper = cloudscraper.create_scraper(browser={'browser': 'chrome', 'platform': 'windows'})
        # Timeout reduzido para não travar a interface do usuário
        r = scraper.get("https://www.forexfactory.com/calendar?week=current", timeout=5)
        
        if r.status_code != 200: return None
        soup = BeautifulSoup(r.text, 'html.parser')
        rows = soup.find_all('tr', class_='calendar__row')
        
        data = []
        last_d = ""; last_t = ""
        m_map = {'Jan':'01','Feb':'02','Mar':'03','Apr':'04','May':'05','Jun':'06','Jul':'07','Aug':'08','Sep':'09','Oct':'10','Nov':'11','Dec':'12'}

        for row in rows:
            try:
                # 1. Primeiro captura a Data, pois há linhas de cabeçalho na tabela que só contêm a Data e quebram no resto
                d_td = row.find('td', class_='calendar__date')
                if d_td and d_td.text.strip():
                    p = d_td.text.strip().split()
                    if len(p) >= 3: 
                        last_d = f"{p[2].zfill(2)}/{m_map.get(p[1], '01')}"

                # Filtro de Moeda e Impacto (só avança se a linha for realmente um evento)
                curr_td = row.find('td', class_='calendar__currency')
                if not curr_td: continue
                curr = curr_td.text.strip()
                if curr not in ['USD', 'EUR', 'GBP', 'BRL']: continue
                
                imp_td = row.find('td', class_='calendar__impact')
                impact = "ALTO" if 'icon--ff-impact-red' in str(imp_td) else "MÉDIO" if 'icon--ff-impact-ora' in str(imp_td) else "BAIXO"
                if impact == "BAIXO": continue

                # Captura de Horário
                t_td = row.find('td', class_='calendar__time')
                if t_td and t_td.text.strip(): 
                    last_t = t_td.text.strip()

                data.append({
                    'Data': last_d, 'Horário': last_t if last_t else "--:--",
                    'Moeda': curr, 'Evento': row.find('td', class_='calendar__event').text.strip(),
                    'Impacto': impact,
                    'Actual': row.find('td', class_='calendar__actual').text.strip() or "-",
                    'Estimate': row.find('td', class_='calendar__forecast').text.strip() or "-",
                    'Previous': row.find('td', class_='calendar__previous').text.strip() or "-"
                })
            except Exception as e: 
                continue
        return pd.DataFrame(data) if data else None
    except: return None