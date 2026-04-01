import pandas as pd
import numpy as np
from app.services.firebase_service import get_trades, get_sub_accounts
from app.core.calculator import (
    calculate_win_rate, 
    calculate_profit_factor, 
    calculate_expectancy, 
    calculate_max_drawdown,
    get_accumulated_series,
    calculate_liquid_assertiveness,
    calculate_meta_progression
)

def _filter_trades(trades, sub_account_id=None, start_date=None, end_date=None):
    if not trades:
        return pd.DataFrame()
    
    df = pd.DataFrame(trades)
    df['data'] = pd.to_datetime(df['data'])
    
    if sub_account_id:
        df = df[df['conta_id'] == sub_account_id]
        
    if start_date:
        df = df[df['data'] >= pd.to_datetime(start_date)]
        
    if end_date:
        df = df[df['data'] <= pd.to_datetime(end_date)]
        
    return df


def get_dashboard_summary(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None):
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
            "meta_2_0": {"next_10": 0.0, "next_50": 0.0}
        }
    
    accounts = get_sub_accounts(user_id)
    valor_risco = 100.0 
    if accounts:
        if sub_account_id:
            acc = next((a for a in accounts if a.get("id") == sub_account_id), accounts[0])
            valor_risco = float(acc.get("valor_risco_usd", 100.0))
        else:
            valor_risco = float(accounts[0].get("valor_risco_usd", 100.0))

    total_r = df["resultado_r"].sum()
    avg_r = total_r / len(df) if len(df) > 0 else 0

    return {
        "win_rate": calculate_win_rate(df, use_r=True, valor_risco_usd=valor_risco),
        "profit_factor": calculate_profit_factor(df, use_r=True, valor_risco_usd=valor_risco),
        "expectancy": calculate_expectancy(df, use_r=True, valor_risco_usd=valor_risco),
        "max_drawdown": calculate_max_drawdown(df, use_r=True, valor_risco_usd=valor_risco),
        "total_trades": len(df),
        "avg_r": float(avg_r),
        "total_r": float(total_r),
        "liquid_win_rate": calculate_liquid_assertiveness(df),
        "meta_2_0": calculate_meta_progression(df, target_rr=2.0)
    }


def get_performance_analytics(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None):
    trades = get_trades(user_id)
    df = _filter_trades(trades, sub_account_id, start_date, end_date)
    
    if df.empty:
        return {"by_asset": [], "by_day": [], "by_setup": [], "errors_freq": [], "stops_freq": []}
    
    # Performance by Asset (PnL in R)
    by_asset = df.groupby('ativo')['resultado_r'].sum().sort_values(ascending=False).reset_index()
    
    # Performance by Day of Week
    df['dia_semana'] = df['data'].dt.day_name()
    dias_map = {
        "Monday": "Segunda", "Tuesday": "Terça", "Wednesday": "Quarta",
        "Thursday": "Quinta", "Friday": "Sexta", "Saturday": "Sábado", "Sunday": "Domingo"
    }
    df['dia_semana_pt'] = df['dia_semana'].map(dias_map)
    ordem_dias = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]
    by_day = df.groupby('dia_semana_pt')['resultado_r'].sum().reindex(ordem_dias).fillna(0).reset_index()

    # Performance by Setup
    by_setup = df.groupby('setup')['resultado_r'].sum().sort_values(ascending=False).reset_index()
    
    # Error Analysis (Frequency)
    df_err = df[df['erro_comum'].notna() & (df['erro_comum'] != "")]
    errors = df_err['erro_comum'].value_counts().reset_index()
    errors.columns = ['name', 'value'] # Recharts standard
    
    # Motivo Stop (Frequency)
    df_stop = df[df['motivo_stop'].notna() & (df['motivo_stop'] != "")]
    stops = df_stop['motivo_stop'].value_counts().reset_index()
    stops.columns = ['name', 'value'] # Recharts standard

    return {
        "by_asset": by_asset.to_dict(orient="records"),
        "by_day": by_day.to_dict(orient="records"),
        "by_setup": by_setup.to_dict(orient="records"),
        "errors_freq": errors.to_dict(orient="records"),
        "stops_freq": stops.to_dict(orient="records")
    }


def get_equity_curve(user_id: str, sub_account_id: str = None, start_date: str = None, end_date: str = None):
    trades = get_trades(user_id)
    df = _filter_trades(trades, sub_account_id, start_date, end_date)
    
    if df.empty:
        return []
    
    series = get_accumulated_series(df, use_r=True)
    series['data'] = series['data'].apply(lambda x: x.isoformat() if hasattr(x, 'isoformat') else str(x))
    return series.to_dict(orient="records")

def get_user_trades(user_id: str, limit: int = 50, sub_account_id: str = None):
    trades = get_trades(user_id)
    if sub_account_id:
        trades = [t for t in trades if t.get("conta_id") == sub_account_id]
        
    trades.sort(key=lambda x: x.get('data', ''), reverse=True)
    return trades[:limit]

