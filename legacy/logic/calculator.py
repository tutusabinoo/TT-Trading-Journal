"""
Funções de cálculo para análise de performance.

Foco em R:R. O valor em USD é sempre calculado em tempo real via:
  Resultado USD = (Banca × % Risco) × Resultado_em_R

Não armazena resultado_financeiro; tudo é late binding.
"""
from __future__ import annotations

from typing import Optional

import numpy as np
import pandas as pd


RESULTADO_R_COL = "resultado_r"
RESULTADO_USD_COL = "resultado_financeiro"  # coluna computada, nunca lida do banco
DATA_COL = "data"


def compute_valor_risco_usd(tamanho_banca_usd: float, risco_pct: float) -> float:
    """
    Calcula o valor de 1R em USD pela fórmula obrigatória.

    Valor do Risco = Banca × (% Risco / 100)
    """
    return tamanho_banca_usd * (risco_pct / 100.0)


def r_to_usd(resultado_r: float, valor_risco_usd: float) -> float:
    """Converte resultado em R para USD."""
    return resultado_r * valor_risco_usd


def add_resultado_usd_to_df(
    df: pd.DataFrame, valor_risco_usd: float
) -> pd.DataFrame:
    """
    Adiciona coluna resultado_financeiro computada em tempo real.
    Não altera o DataFrame in-place; retorna cópia.
    """
    if df.empty or RESULTADO_R_COL not in df.columns:
        return df.copy()
    out = df.copy()
    out[RESULTADO_USD_COL] = out[RESULTADO_R_COL] * valor_risco_usd
    return out


def _ensure_resultado_r(
    df: pd.DataFrame, valor_risco_usd: float = 1.0
) -> pd.DataFrame:
    """
    Garante que o DataFrame tenha coluna resultado_r.
    Para dados antigos com resultado_financeiro: deriva resultado_r = usd / valor_risco.
    """
    if df.empty:
        return df
    if RESULTADO_R_COL in df.columns:
        return df.copy()
    if RESULTADO_USD_COL in df.columns and valor_risco_usd and valor_risco_usd != 0:
        out = df.copy()
        out[RESULTADO_R_COL] = out[RESULTADO_USD_COL] / valor_risco_usd
        return out
    raise ValueError("DataFrame precisa de 'resultado_r'.")


def _normalize_df(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0
) -> pd.DataFrame:
    """
    Garante colunas necessárias e ordenação por data.
    use_r=True: prioriza resultado_r.
    valor_risco_usd: para derivar resultado_r de dados antigos.
    """
    if df.empty:
        return df

    if use_r:
        df_norm = _ensure_resultado_r(df, valor_risco_usd)
        col = RESULTADO_R_COL
    else:
        col = RESULTADO_USD_COL
        df_norm = df.copy()
        if col not in df_norm.columns:
            # Computar USD a partir de R
            df_norm = _ensure_resultado_r(df_norm, valor_risco_usd)
            df_norm[col] = df_norm[RESULTADO_R_COL] * valor_risco_usd

    if DATA_COL not in df_norm.columns:
        raise ValueError(f"Coluna obrigatória ausente: {DATA_COL}")

    df_norm[DATA_COL] = pd.to_datetime(df_norm[DATA_COL])
    df_norm = df_norm.sort_values(DATA_COL)
    return df_norm


def calculate_win_rate(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0
) -> Optional[float]:
    """
    Calcula o Win Rate em porcentagem (baseado em R ou USD).

    Definição: quantidade de trades com resultado > 0 / total de trades.
    """
    if df.empty:
        return None

    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    n_trades = len(df_norm)
    if n_trades == 0:
        return None

    wins = (df_norm[col] > 0).sum()
    return (wins / n_trades) * 100.0


def calculate_profit_factor(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0
) -> Optional[float]:
    """
    Calcula o Profit Factor (baseado em R ou USD).

    Definição: soma dos ganhos / soma absoluta das perdas.
    Sem perdas retorna infinito.
    """
    if df.empty:
        return None

    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    profits = df_norm.loc[df_norm[col] > 0, col].sum()
    losses = df_norm.loc[df_norm[col] < 0, col].sum()

    if losses == 0:
        return float("inf") if profits > 0 else None

    return float(profits / abs(losses))


def calculate_expectancy(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0
) -> Optional[float]:
    """
    Calcula a Expectativa em R (ou USD).

    Fórmula: E = (WinRate * AvgWin) - (LossRate * AvgLoss)
    """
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


def calculate_max_drawdown(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0
) -> Optional[float]:
    """
    Calcula o Máximo Drawdown (baseado em R ou USD).

    Em R: retorna valor absoluto em R (ex: 5.2 = 5,2R de drawdown).
    Em USD: retorna porcentagem da curva de capital.
    """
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


def get_accumulated_series(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0, initial_balance: float = 0.0, start_date: Optional[pd.Timestamp | str] = None
) -> pd.DataFrame:
    """
    Retorna DataFrame com data agregada e série acumulada (R ou USD).
    """
    if df.empty:
        return pd.DataFrame(columns=[DATA_COL, "acumulado"])

    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    
    # Agrupamento Diário para eliminar o ruído intradia do gráfico de performance
    df_diario = df_norm.groupby(pd.to_datetime(df_norm[DATA_COL]).dt.date)[col].sum().reset_index()
    df_diario.columns = [DATA_COL, col]
    
    df_diario["pnl"] = df_diario[col]
    df_diario["acumulado"] = df_diario[col].cumsum() + initial_balance
    
    anchor_date = pd.to_datetime(start_date).date() if start_date is not None else df_diario[DATA_COL].iloc[0]
    
    initial_row = pd.DataFrame([{DATA_COL: anchor_date, "acumulado": initial_balance, "pnl": 0.0}])
    res = pd.concat([initial_row, df_diario[[DATA_COL, "acumulado", "pnl"]]], ignore_index=True)
    res = res.sort_values(DATA_COL)
    
    return res


# Limites para classificação TP / SL / BE
R_BE_MIN = -0.2
R_BE_MAX = 0.2


def get_tp_sl_be_counts(df: pd.DataFrame) -> dict:
    """
    Retorna contagem de trades por categoria.
    TP: R > 0.2 | SL: R < -0.2 | BE: -0.2 <= R <= 0.2
    """
    if df.empty or RESULTADO_R_COL not in df.columns:
        return {"tp": 0, "sl": 0, "be": 0, "total": 0}

    r = df[RESULTADO_R_COL]
    tp = int((r > R_BE_MAX).sum())
    sl = int((r < R_BE_MIN).sum())
    be = int(((r >= R_BE_MIN) & (r <= R_BE_MAX)).sum())
    return {"tp": tp, "sl": sl, "be": be, "total": len(df)}


def calculate_assertividade_bruta(df: pd.DataFrame) -> Optional[float]:
    """(TP + BE) / Total em %."""
    c = get_tp_sl_be_counts(df)
    if c["total"] == 0:
        return None
    return (c["tp"] + c["be"]) / c["total"] * 100.0


def calculate_assertividade_liquida(df: pd.DataFrame) -> Optional[float]:
    """TP / Total em %."""
    c = get_tp_sl_be_counts(df)
    if c["total"] == 0:
        return None
    return c["tp"] / c["total"] * 100.0


# Mapeamento motivo_stop -> consequência para penalidades
MOTIVO_STOP_CONSEQUENCIAS = {
    "Stop de jogo": ("Stop OK", None),
    "Erro técnico/de leitura": ("Reestudar o momento do print", "estudos_pendentes"),
    "Erro de disciplina": ("30 Flexões/ABS no próximo treino", "flexoes"),
}


def get_penalidades_acumuladas(df: pd.DataFrame) -> dict:
    """
    Acumula consequências pendentes.
    Retorna: {"flexoes": N, "estudos_pendentes": N, "detalhes": [...]}
    """
    if df.empty or "motivo_stop" not in df.columns:
        return {"flexoes": 0, "estudos_pendentes": 0, "detalhes": []}

    flexoes = 0
    estudos = 0
    detalhes = []

    for _, row in df.iterrows():
        motivo = row.get("motivo_stop") or ""
        if motivo not in MOTIVO_STOP_CONSEQUENCIAS:
            continue
        consequencia, tipo = MOTIVO_STOP_CONSEQUENCIAS[motivo]
        if tipo == "flexoes":
            flexoes += 30
            detalhes.append(f"30 Flexões/ABS — trade {row.get('id', '?')}")
        elif tipo == "estudos_pendentes":
            estudos += 1
            detalhes.append(f"Reestudar print — trade {row.get('id', '?')}")

    return {
        "flexoes": flexoes,
        "estudos_pendentes": estudos,
        "detalhes": detalhes,
    }


def get_daily_pnl(
    df: pd.DataFrame, use_r: bool = True, valor_risco_usd: float = 1.0
) -> pd.DataFrame:
    """
    Retorna PnL agregado por dia (para calendário de performance).
    """
    if df.empty:
        return pd.DataFrame(columns=[DATA_COL, "pnl", "dia_ganhou"])

    df_norm = _normalize_df(df, use_r=use_r, valor_risco_usd=valor_risco_usd)
    col = RESULTADO_R_COL if use_r else RESULTADO_USD_COL
    daily = df_norm.groupby(pd.to_datetime(df_norm[DATA_COL]).dt.date)[col].sum().reset_index()
    daily.columns = [DATA_COL, "pnl"]
    daily["dia_ganhou"] = daily["pnl"] > 0
    return daily
def calculate_avg_mae_winners(df: pd.DataFrame) -> Optional[float]:
    """Média do MAE apenas para trades vencedores (resultado_r > 0)."""
    if df.empty or "mae" not in df.columns or RESULTADO_R_COL not in df.columns:
        return None
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    res = winners["mae"].dropna().mean()
    return float(res) if pd.notna(res) else None


def calculate_avg_mfe_winners(df: pd.DataFrame) -> Optional[float]:
    """Média do MFE apenas para trades vencedores (resultado_r > 0)."""
    if df.empty or "mfe" not in df.columns or RESULTADO_R_COL not in df.columns:
        return None
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    res = winners["mfe"].dropna().mean()
    return float(res) if pd.notna(res) else None


def calculate_avg_r_winners(df: pd.DataFrame) -> Optional[float]:
    """Média do Resultado RR para trades vencedores (resultado_r > 0)."""
    if df.empty or RESULTADO_R_COL not in df.columns:
        return None
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    res = winners[RESULTADO_R_COL].dropna().mean()
    return float(res) if pd.notna(res) else None


def calculate_avg_mfe_losers(df: pd.DataFrame) -> Optional[float]:
    """Média do MFE para trades perdedores (resultado_r < 0)."""
    if df.empty or "mfe" not in df.columns or RESULTADO_R_COL not in df.columns:
        return None
    losers = df[df[RESULTADO_R_COL] < 0]
    if losers.empty:
        return 0.0
    res = losers["mfe"].dropna().mean()
    return float(res) if pd.notna(res) else None


def calculate_exit_efficiency(df: pd.DataFrame) -> Optional[float]:
    """Resultado R Médio / MFE Médio (focado em trades ganhadores)."""
    if df.empty or "mfe" not in df.columns or RESULTADO_R_COL not in df.columns:
        return None
    winners = df[df[RESULTADO_R_COL] > 0]
    if winners.empty:
        return 0.0
    mfe_avg = winners["mfe"].dropna().mean()
    r_avg = winners[RESULTADO_R_COL].dropna().mean()
    if pd.isna(mfe_avg) or mfe_avg == 0:
        return None
    return float(r_avg / mfe_avg)
