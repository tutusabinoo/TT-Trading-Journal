import pandas as pd
import numpy as np
from app.services.firebase_service import get_trades, get_sub_accounts
from app.core.calculator import (
    calculate_win_rate, 
    calculate_profit_factor, 
    calculate_expectancy, 
    calculate_max_drawdown,
    get_accumulated_series,
    get_daily_pnl,
    calculate_liquid_assertiveness,
    calculate_meta_progression,
    calculate_avg_mfe_winners,
    calculate_avg_mae_winners,
    calculate_avg_mfe_losers,
    calculate_avg_r_winners,
    calculate_sentiment_distribution,
    calculate_pnl_by_checklist
)

def _filter_trades(trades, sub_account_id=None, start_date=None, end_date=None):
    print(f"\n===== DEBUG HISTÓRICO: Total de trades brutos retornados do Firestore: {len(trades)} =====")
    if len(trades) > 0:
        print(f"Exemplo do primeiro trade recebido: {trades[0]}")
        print(f"Exemplos de campos 'data' e 'sub_account_id' presentes no banco:")
        for t in trades[:5]:
            print(f" -> ID: {t.get('id')} | Data: {t.get('data')} | SubConta: {t.get('sub_account_id') or t.get('conta_id')}")
    print("====================================================================\n")

    if not trades:
        return pd.DataFrame()
    
    df = pd.DataFrame(trades)
    
    # Limpeza prévia de strings e conversão robusta para evitar NaT
    df['data'] = df['data'].astype(str).str.replace('T', ' ').str.split('.').str[0]
    df['data'] = pd.to_datetime(df['data'], errors='coerce', format='mixed')
    
    # Remove trades com datas inválidas para evitar erros 500
    df = df.dropna(subset=['data'])
    
    if sub_account_id:
        df = df[df['conta_id'] == sub_account_id]
        
    if start_date:
        start_ts = pd.to_datetime(start_date, errors='coerce', format='mixed')
        if pd.notnull(start_ts):
            df = df[df['data'] >= start_ts]
        
    if end_date:
        end_ts = pd.to_datetime(end_date, errors='coerce', format='mixed')
        if pd.notnull(end_ts):
            df = df[df['data'] <= end_ts]
        
    return df


def _clean_for_json(data):
    """Recursively replaces NaN and inf with serializable values."""
    if isinstance(data, dict):
        return {k: _clean_for_json(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [_clean_for_json(v) for v in data]
    elif isinstance(data, float):
        if np.isnan(data) or np.isinf(data):
            return 0.0
        return data
    return data

def get_dashboard_summary(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None, use_r: bool = True):
    trades = get_trades(user_id)
    df = _filter_trades(trades, sub_account_id, start_date, end_date)
    
    if df.empty:
        return {
            "win_rate": 0,
            "profit_factor": 0,
            "expectancy": 0,
            "max_drawdown": 0,
            "total_trades": 0,
            "avg_r": 0,
            "total_r": 0,
            "liquid_win_rate": 0,
            "meta_2_0": {"next_10": 0.0, "next_50": 0.0},
            "avg_mfe_winners": 0,
            "avg_mae_winners": 0,
            "avg_mfe_losers": 0,
            "avg_r_winners": 0
        }
    
    accounts = get_sub_accounts(user_id)
    valor_risco = 100.0 
    if accounts:
        if sub_account_id:
            acc = next((a for a in accounts if a.get("id") == sub_account_id), accounts[0])
            valor_risco = float(acc.get("valor_risco_usd", 100.0))
        else:
            valor_risco = float(accounts[0].get("valor_risco_usd", 100.0))

    if not use_r:
        df["resultado_financeiro"] = df["resultado_r"] * valor_risco
        total_r = df["resultado_financeiro"].sum()
        avg_r = total_r / len(df) if len(df) > 0 else 0
    else:
        total_r = df["resultado_r"].sum()
        avg_r = total_r / len(df) if len(df) > 0 else 0

    res = {
        "win_rate": calculate_win_rate(df, use_r=use_r, valor_risco_usd=valor_risco),
        "profit_factor": calculate_profit_factor(df, use_r=use_r, valor_risco_usd=valor_risco),
        "expectancy": calculate_expectancy(df, use_r=use_r, valor_risco_usd=valor_risco),
        "max_drawdown": calculate_max_drawdown(df, use_r=use_r, valor_risco_usd=valor_risco),
        "total_trades": len(df),
        "avg_r": round(float(avg_r), 2),
        "total_r": round(float(total_r), 1),
        "liquid_win_rate": calculate_liquid_assertiveness(df),
        "meta_2_0": calculate_meta_progression(df, target_rr=2.0),
        "avg_mfe_winners": calculate_avg_mfe_winners(df),
        "avg_mae_winners": calculate_avg_mae_winners(df),
        "avg_mfe_losers": calculate_avg_mfe_losers(df),
        "avg_r_winners": calculate_avg_r_winners(df)
    }
    return _clean_for_json(res)


def get_performance_analytics(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None, use_r: bool = True):
    trades = get_trades(user_id)
    df = _filter_trades(trades, sub_account_id, start_date, end_date)
    
    if df.empty:
        return {"by_asset": [], "by_day": [], "by_setup": [], "errors_freq": [], "stops_freq": [], "by_session": [], "sentiment_dist": [], "checklist_pnl": []}

    accounts = get_sub_accounts(user_id)
    valor_risco = 100.0
    if accounts:
        if sub_account_id:
            acc = next((a for a in accounts if a.get("id") == sub_account_id), accounts[0])
            valor_risco = float(acc.get("valor_risco_usd", 100.0))
        else:
            valor_risco = float(accounts[0].get("valor_risco_usd", 100.0))

    target_col = "resultado_r"
    if not use_r:
        df["resultado_financeiro"] = df["resultado_r"] * valor_risco
        target_col = "resultado_financeiro"
    
    by_asset = df.groupby('ativo')[target_col].sum().sort_values(ascending=False).reset_index()
    by_asset.rename(columns={target_col: "resultado_r"}, inplace=True)
    
    df['dia_semana'] = df['data'].dt.day_name()
    dias_map = {
        "Monday": "Segunda", "Tuesday": "Terça", "Wednesday": "Quarta",
        "Thursday": "Quinta", "Friday": "Sexta", "Saturday": "Sábado", "Sunday": "Domingo"
    }
    df['dia_semana_pt'] = df['dia_semana'].map(dias_map)
    ordem_dias = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]
    by_day = df.groupby('dia_semana_pt')[target_col].sum().reindex(ordem_dias).fillna(0).reset_index()
    by_day.rename(columns={target_col: "resultado_r"}, inplace=True)

    by_setup = df.groupby('setup')[target_col].sum().sort_values(ascending=False).reset_index()
    by_setup.rename(columns={target_col: "resultado_r"}, inplace=True)
    
    df_err = df[df['erro_comum'].notna() & (df['erro_comum'] != "")]
    errors = df_err['erro_comum'].value_counts().reset_index()
    errors.columns = ['name', 'value']
    
    df_stop = df[df['motivo_stop'].notna() & (df['motivo_stop'] != "")]
    stops = df_stop['motivo_stop'].value_counts().reset_index()
    stops.columns = ['name', 'value']

    if 'session' in df.columns:
        df_session = df[df['session'].notna() & (df['session'] != "") & (df['session'] != "Não Definido")]
        by_session = df_session.groupby('session')[target_col].sum().sort_values(ascending=False).reset_index()
        by_session.rename(columns={target_col: "resultado_r"}, inplace=True)
        by_session_list = by_session.to_dict(orient="records")
    else:
        by_session_list = []

    # Get equity curve to include in analytics
    series = get_accumulated_series(df, use_r=use_r, valor_risco_usd=valor_risco)
    series['data'] = series['data'].apply(lambda x: x.isoformat() if hasattr(x, 'isoformat') else str(x))
    equity_curve = series.to_dict(orient="records")
    
    # Novo: Mapa de PnL diário para o Calendário Profissional
    daily_df = get_daily_pnl(df, use_r=use_r, valor_risco_usd=valor_risco)
    daily_df['data'] = daily_df['data'].apply(lambda x: x.isoformat() if hasattr(x, 'isoformat') else str(x))
    daily_pnl = daily_df.set_index('data')['pnl'].to_dict()

    res = {
        "by_asset": by_asset.to_dict(orient="records"),
        "by_day": by_day.to_dict(orient="records"),
        "by_setup": by_setup.to_dict(orient="records"),
        "errors_freq": errors.to_dict(orient="records"),
        "stops_freq": stops.to_dict(orient="records"),
        "by_session": by_session_list,
        "sentiment_dist": calculate_sentiment_distribution(df),
        "checklist_pnl": calculate_pnl_by_checklist(df),
        "equity_curve": equity_curve,
        "daily_pnl": daily_pnl
    }
    return _clean_for_json(res)

def get_equity_curve(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None, use_r: bool = True):
    trades = get_trades(user_id)
    df = _filter_trades(trades, sub_account_id, start_date, end_date)
    
    if df.empty:
        return []
    
    accounts = get_sub_accounts(user_id)
    valor_risco = 100.0
    if accounts:
        if sub_account_id:
            acc = next((a for a in accounts if a.get("id") == sub_account_id), accounts[0])
            valor_risco = float(acc.get("valor_risco_usd", 100.0))
        else:
            valor_risco = float(accounts[0].get("valor_risco_usd", 100.0))

    series = get_accumulated_series(df, use_r=use_r, valor_risco_usd=valor_risco)
    series['data'] = series['data'].apply(lambda x: x.isoformat() if hasattr(x, 'isoformat') else str(x))
    return _clean_for_json(series.to_dict(orient="records"))

def get_user_trades(user_id: str, limit: int = 50, sub_account_id: str = None, start_date: str = None, end_date: str = None, use_r: bool = True):
    trades = get_trades(user_id)
    df = _filter_trades(trades, sub_account_id, start_date, end_date)
    
    if df.empty:
        return []
        
    accounts = get_sub_accounts(user_id)
    valor_risco = 100.0
    if accounts:
        if sub_account_id:
            acc = next((a for a in accounts if a.get("id") == sub_account_id), accounts[0])
            valor_risco = float(acc.get("valor_risco_usd", 100.0))
        else:
            valor_risco = float(accounts[0].get("valor_risco_usd", 100.0))

    df_clean = df.replace({np.nan: None})
    trades_list = df_clean.sort_values(by='data', ascending=False).head(limit).to_dict(orient="records")

    if not use_r:
        for t in trades_list:
            raw_r = t.get("resultado_r")
            if raw_r is not None and raw_r != 'None':
                try:
                    t["resultado_financeiro"] = float(raw_r) * valor_risco
                except (ValueError, TypeError):
                    t["resultado_financeiro"] = 0.0

    for t in trades_list:
        if isinstance(t.get('data'), pd.Timestamp):
            t['data'] = t['data'].isoformat()
        elif t.get('data') is pd.NaT:
            t['data'] = None

    return _clean_for_json(trades_list)

def get_full_dashboard_data(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None, use_r: bool = True):
    """Retorna o pacote completo de dados (sumário + analytics + trades) para garantir paridade UI/PDF."""
    summary = get_dashboard_summary(user_id, sub_account_id, start_date, end_date, use_r)
    analytics = get_performance_analytics(user_id, sub_account_id, start_date, end_date, use_r)
    trades = get_user_trades(user_id, limit=100, sub_account_id=sub_account_id, start_date=start_date, end_date=end_date, use_r=use_r)
    
    return {
        "summary": summary,
        "analytics": analytics,
        "trades": trades,
        "period_label": f"{start_date} a {end_date}" if start_date and end_date else "Todo o Periodo",
        "use_r": use_r
    }
