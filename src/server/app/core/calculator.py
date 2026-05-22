"""
Funções de cálculo para análise de performance.
Foco em R:R. O valor em USD é sempre calculado em tempo real via:
  Resultado USD = (Banca × % Risco) × Resultado_em_R
"""
from __future__ import annotations
from typing import Optional
import numpy as np
import pandas as pd

RESULTADO_R_COL = "resultado_r"
RESULTADO_USD_COL = "resultado_financeiro"  # coluna computada, nunca lida do banco
DATA_COL = "data"

def compute_valor_risco_usd(tamanho_banca_usd: float, risco_pct: float) -> float:
    return tamanho_banca_usd * (risco_pct / 100.0)

def r_to_usd(resultado_r: float, valor_risco_usd: float) -> float:
    return resultado_r * valor_risco_usd

def add_resultado_usd_to_df(df: pd.DataFrame, valor_risco_usd: float) -> pd.DataFrame:
    if df.empty or RESULTADO_R_COL not in df.columns:
        return df.copy()
    out = df.copy()
    out[RESULTADO_USD_COL] = out[RESULTADO_R_COL] * valor_risco_usd
    return out

def _ensure_resultado_r(df: pd.DataFrame, valor_risco_usd: float = 1.0) -> pd.DataFrame:
    if df.empty:
        return df
    if RESULTADO_R_COL in df.columns:
        return df.copy()
    if RESULTADO_USD_COL in df.columns and valor_risco_usd and valor_risco_usd != 0:
        out = df.copy()
        out[RESULTADO_R_COL] = out[RESULTADO_USD_COL] / valor_risco_usd
        return out
    raise ValueError("DataFrame precisa de 'resultado_r'.")

def _normalize_df(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0) -> pd.DataFrame:
    if df.empty:
        return df
    if use_r:
        df_norm = _ensure_resultado_r(df, valor_risco_usd)
        col = RESULTADO_R_COL
    else:
        col = RESULTADO_USD_COL
        df_norm = df.copy()
        if col not in df_norm.columns:
            df_norm = _ensure_resultado_r(df_norm, valor_risco_usd)
            df_norm[col] = df_norm[RESULTADO_R_COL] * valor_risco_usd
    if DATA_COL not in df_norm.columns:
        raise ValueError(f"Coluna obrigatória ausente: {DATA_COL}")
    
    # Conversão flexível para evitar erros com formatos mistos
    df_norm[DATA_COL] = df_norm[DATA_COL].astype(str).str.replace('T', ' ').str.split('.').str[0]
    df_norm[DATA_COL] = pd.to_datetime(df_norm[DATA_COL], errors='coerce', format='mixed')
    df_norm = df_norm.dropna(subset=[DATA_COL])
    
    df_norm = df_norm.sort_values(DATA_COL)
    return df_norm

def calculate_win_rate(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0) -> Optional[float]:
    if df.empty:
        return None
    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    n_trades = len(df_norm)
    if n_trades == 0:
        return None
    wins = (df_norm[col] > 0).sum()
    return float((wins / n_trades) * 100.0)

def calculate_profit_factor(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0) -> Optional[float]:
    if df.empty:
        return None
    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    profits = df_norm.loc[df_norm[col] > 0, col].sum()
    losses = df_norm.loc[df_norm[col] < 0, col].sum()
    if losses == 0:
        return float("inf") if profits > 0 else None
    return float(profits / abs(losses))

def calculate_expectancy(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0) -> Optional[float]:
    if df.empty:
        return None
    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    n = len(df_norm)
    if n == 0:
        return None
    wins = df_norm[df_norm[col] > 0][col]
    losses = df_norm[df_norm[col] < 0][col]
    n_wins = len(wins)
    n_losses = len(losses)
    avg_win = wins.mean() if n_wins > 0 else 0.0
    avg_loss = abs(losses.mean()) if n_losses > 0 else 0.0
    win_rate = n_wins / n
    loss_rate = n_losses / n
    expectancy = (win_rate * avg_win) - (loss_rate * avg_loss)
    return float(expectancy)

def calculate_max_drawdown(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0) -> Optional[float]:
    if df.empty:
        return None
    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    equity = df_norm[col].cumsum().values
    if len(equity) == 0:
        return None
    running_max = np.maximum.accumulate(equity)
    running_max[running_max == 0] = 1e-9
    drawdowns = equity - running_max
    max_dd = drawdowns.min()
    if use_r:
        return float(abs(max_dd))
    return float(abs(max_dd) / running_max[-1] * 100.0) if running_max[-1] != 0 else 0.0

def get_accumulated_series(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0, initial_balance: float = 0.0, start_date: Optional[pd.Timestamp | str] = None) -> pd.DataFrame:
    if df.empty:
        return pd.DataFrame(columns=[DATA_COL, "acumulado"])
    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    df_diario = df_norm.groupby(df_norm[DATA_COL].dt.date)[col].sum().reset_index()
    df_diario.columns = [DATA_COL, col]
    df_diario["acumulado"] = df_diario[col].cumsum() + initial_balance
    anchor_ts = pd.to_datetime(start_date, errors='coerce', format='mixed') if start_date is not None else None
    anchor_date = anchor_ts.date() if anchor_ts is not None else df_diario[DATA_COL].iloc[0]
    initial_row = pd.DataFrame([{DATA_COL: anchor_date, col: 0, "acumulado": initial_balance}])
    res = pd.concat([initial_row, df_diario[[DATA_COL, col, "acumulado"]]], ignore_index=True)
    res = res.sort_values(DATA_COL)
    return res

def get_tp_sl_be_counts(df: pd.DataFrame) -> dict:
    if df.empty or RESULTADO_R_COL not in df.columns:
        return {"tp": 0, "sl": 0, "be": 0, "total": 0}
    r = df[RESULTADO_R_COL]
    tp = int((r > 0.2).sum())
    sl = int((r < -0.2).sum())
    be = int(((r >= -0.2) & (r <= 0.2)).sum())
    return {"tp": tp, "sl": sl, "be": be, "total": len(df)}

def calculate_liquid_assertiveness(df: pd.DataFrame) -> Optional[float]:
    """Calcula a assertividade desconsiderando BE (Break-evens)."""
    counts = get_tp_sl_be_counts(df)
    tp = counts["tp"]
    sl = counts["sl"]
    if (tp + sl) == 0:
        return None
    return float((tp / (tp + sl)) * 100.0)

def calculate_meta_progression(df: pd.DataFrame, target_rr: float = 2.0) -> dict:
    """Calcula o R necessário para os próximos 10 e 50 trades para atingir Meta 2.0."""
    if df.empty or RESULTADO_R_COL not in df.columns:
        return {"next_10": 0.0, "next_50": 0.0}
    
    current_total_r = df[RESULTADO_R_COL].sum()
    total_trades = len(df)
    
    def get_needed(horizon):
        # Fórmula: (Total_R + Needed_R) / (Total_Trades + Horizon) = target_rr
        # Needed_R = (target_rr * (Total_Trades + Horizon)) - Total_R
        needed = (target_rr * (total_trades + horizon)) - current_total_r
        return max(0, float(needed / horizon))

    return {
        "next_10": get_needed(10),
        "next_50": get_needed(50)
    }

def calculate_avg_mfe_winners(df: pd.DataFrame) -> float:
    if df.empty or 'mfe' not in df.columns:
        return 0.0
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    return float(winners['mfe'].mean())

def calculate_avg_mae_winners(df: pd.DataFrame) -> float:
    if df.empty or 'mae' not in df.columns:
        return 0.0
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    return float(winners['mae'].abs().mean())

def calculate_avg_mfe_losers(df: pd.DataFrame) -> float:
    if df.empty or 'mfe' not in df.columns:
        return 0.0
    losers = df[df[RESULTADO_R_COL] <= 0]
    if losers.empty:
        return 0.0
    return float(losers['mfe'].mean())

def calculate_avg_r_winners(df: pd.DataFrame) -> float:
    if df.empty or RESULTADO_R_COL not in df.columns:
        return 0.0
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    return float(winners[RESULTADO_R_COL].mean())

def calculate_sentiment_distribution(df: pd.DataFrame) -> list:
    """Calcula a frequência de cada sentimento (Normal, Hesitante, Medo)."""
    if df.empty or 'sentimento' not in df.columns:
        return []
    
    # Filtra valores vazios ou nulos
    df_sent = df[df['sentimento'].notna() & (df['sentimento'] != "")]
    if df_sent.empty:
        return []
        
    counts = df_sent['sentimento'].value_counts().reset_index()
    counts.columns = ['name', 'value']
    return counts.to_dict(orient="records")

def calculate_pnl_by_checklist(df: pd.DataFrame) -> list:
    """Calcula o PnL acumulado por score de checklist (0-10)."""
    # Tenta encontrar a coluna de checklist
    col_name = None
    for c in ['score_checklist', 'checklist_score', 'score', 'check_score']:
        if c in df.columns:
            col_name = c
            break
    
    if df.empty or not col_name:
        return []
        
    df_check = df.copy()
    
    # Função para extrair score numérico (trata "8/10", "8", 8)
    def parse_score(val):
        if pd.isna(val) or val == "": return None
        if isinstance(val, (int, float)): return val
        if isinstance(val, str):
            if "/" in val:
                try:
                    parts = val.split("/")
                    return float(parts[0])
                except: return None
            try: return float(val)
            except: return None
        return None

    df_check['parsed_score'] = df_check[col_name].apply(parse_score)
    df_check = df_check[df_check['parsed_score'].notna()]
    
    if df_check.empty:
        return []
        
    # Agrupa por score e soma PnL
    by_score = df_check.groupby('parsed_score')[RESULTADO_R_COL].sum().reset_index()
    by_score.columns = ['score', 'resultado_r']
    
    # Arredonda o score para inteiro para o grid 0-10
    by_score['score'] = by_score['score'].round().astype(int)
    by_score = by_score.groupby('score')['resultado_r'].sum().reset_index()
    
    # Garante que todos os scores de 0 a 10 apareçam
    all_scores = pd.DataFrame({'score': range(0, 11)})
    final = pd.merge(all_scores, by_score, on='score', how='left').fillna(0)
    
    records = final[['score', 'resultado_r']].to_dict(orient="records")
    # Add 'pnl' alias so both field names work on frontend
    for r in records:
        r['pnl'] = r['resultado_r']
    return records

def get_daily_pnl(df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0) -> pd.DataFrame:
    """Retorna PnL agregado por dia (para calendário de performance)."""
    if df.empty:
        return pd.DataFrame(columns=[DATA_COL, "pnl", "dia_ganhou"])

    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    daily = df_norm.groupby(df_norm[DATA_COL].dt.date)[col].sum().reset_index()
    daily.columns = [DATA_COL, "pnl"]
    daily["dia_ganhou"] = daily["pnl"] > 0
    return daily
