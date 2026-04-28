import pandas as pd
import numpy as np
from fpdf import FPDF
from datetime import datetime

class TT_Report(FPDF):
    def header(self):
        if self.page_no() == 1:
            self.set_fill_color(14, 17, 23) # Deep Slate
            self.rect(0, 0, 210, 35, 'F')
            self.set_text_color(96, 180, 255) # #60B4FF
            self.set_font("helvetica", "B", 24)
            self.set_xy(15, 10)
            self.cell(0, 10, "TRADING TERMINAL", 0, 1, "L")
            self.set_text_color(150, 150, 150)
            self.set_font("helvetica", "B", 9)
            self.set_xy(15, 20)
            self.cell(0, 5, "INSTITUTIONAL PERFORMANCE REPORT", 0, 1, "L")
            self.ln(15)

    def footer(self):
        self.set_y(-15)
        self.set_font("helvetica", "I", 8)
        self.set_text_color(100, 100, 100)
        self.cell(0, 10, f"TT Trading Journal | {datetime.now().strftime('%d/%m/%Y')} | Page {self.page_no()}", 0, 0, "C")

    def chapter_title(self, title):
        self.set_font("helvetica", "B", 12)
        self.set_text_color(96, 180, 255) # Match #60B4FF
        self.set_fill_color(240, 244, 248)
        self.cell(0, 10, f"  {title}", 0, 1, "L", True)
        self.ln(4)

def _clean(text):
    if text is None: return ""
    # fpdf standard fonts only support latin-1. 
    # We remove any non-latin1 characters and emojis that break fpdf.
    import re
    text = str(text)
    # Remove surrogate pairs and non-latin1
    clean_text = "".join(c for c in text if ord(c) < 256)
    return clean_text

def generate_overview_pdf(data: dict) -> bytes:
    """Gera PDF de Visão Geral reorganizado para paridade narrativa com o Dashboard."""
    pdf = TT_Report(orientation="P", unit="mm", format="A4")
    pdf.set_margins(15, 20, 15)
    pdf.add_page()
    
    summary = data.get("summary", {})
    analytics = data.get("analytics", {})
    trades = data.get("trades", [])
    period_label = data.get("period_label", "Geral")
    use_r = data.get("use_r", True)

    if not summary:
        pdf.set_font("helvetica", "B", 12)
        pdf.cell(0, 20, "Nenhum dado encontrado para o periodo selecionado.", 0, 1, "C")
        return bytes(pdf.output())

    # --- 1. SUMARIO EXECUTIVO ---
    pdf.chapter_title(f"1. SUMARIO EXECUTIVO - {period_label}")
    
    pdf.set_fill_color(250, 251, 252)
    pdf.set_draw_color(230, 233, 237)
    
    col_w = 45
    pdf.set_font("helvetica", "B", 7)
    pdf.set_text_color(120, 130, 140)
    pdf.cell(col_w, 7, "PNL ACUMULADO", 1, 0, "C", True)
    pdf.cell(col_w, 7, "WIN RATE", 1, 0, "C", True)
    pdf.cell(col_w, 7, "PROFIT FACTOR", 1, 0, "C", True)
    pdf.cell(col_w, 7, "MAX DRAWDOWN", 1, 1, "C", True)

    pdf.set_font("helvetica", "B", 11)
    pdf.set_text_color(14, 17, 23)
    
    total_r = summary.get("total_r", 0)
    win_rate = summary.get("win_rate", 0)
    pf = summary.get("profit_factor", 0)
    mdd = summary.get("max_drawdown", 0)
    
    val_tot = f"{total_r:+.1f}R" if use_r else f"${total_r:,.2f}"
    pdf.cell(col_w, 10, val_tot, 1, 0, "C")
    pdf.cell(col_w, 10, f"{win_rate:.1f}%", 1, 0, "C")
    pdf.cell(col_w, 10, f"{pf:.2f}", 1, 0, "C")
    pdf.cell(col_w, 10, f"{mdd:.1f}R", 1, 1, "C")
    
    pdf.ln(5)
    pdf.set_font("helvetica", "B", 7)
    pdf.set_text_color(120, 130, 140)
    pdf.cell(col_w, 7, "TOTAL TRADES", 1, 0, "C", True)
    pdf.cell(col_w, 7, "EXPECTATIVA", 1, 0, "C", True)
    pdf.cell(col_w, 7, "MEDIA R (WIN)", 1, 0, "C", True)
    pdf.cell(col_w, 7, "LIQUID WR", 1, 1, "C", True)
    
    pdf.set_font("helvetica", "B", 11)
    pdf.set_text_color(14, 17, 23)
    pdf.cell(col_w, 10, str(summary.get("total_trades", 0)), 1, 0, "C")
    pdf.cell(col_w, 10, f"{summary.get('expectancy', 0):.2f}R", 1, 0, "C")
    pdf.cell(col_w, 10, f"{summary.get('avg_r_winners', 0):.2f}R", 1, 0, "C")
    pdf.cell(col_w, 10, f"{summary.get('liquid_win_rate', 0):.1f}%", 1, 1, "C")
    pdf.ln(10)

    # --- 2. METRICAS DE PROCESSO E RISCO (MFE/MAE) ---
    pdf.chapter_title("2. METRICAS DE PROCESSO E RISCO")
    pdf.set_font("helvetica", "B", 8)
    pdf.set_text_color(80, 80, 80)
    
    col_process = 38
    pdf.cell(col_process, 7, "AVG MFE (WIN)", 0, 0, "L")
    pdf.cell(col_process, 7, "RR MEDIO", 0, 0, "L")
    pdf.cell(col_process, 7, "AVG MAE (WIN)", 0, 0, "L")
    pdf.cell(col_process, 7, "AVG MFE (LOSS)", 0, 1, "L")
    
    pdf.set_font("helvetica", "B", 10)
    pdf.set_text_color(14, 17, 23)
    pdf.cell(col_process, 8, f"{summary.get('avg_mfe_winners', 0):.2f}R", 0, 0, "L")
    pdf.cell(col_process, 8, f"{summary.get('avg_r_winners', 0):.2f}R", 0, 0, "L")
    pdf.cell(col_process, 8, f"{summary.get('avg_mae_winners', 0):.1f}%", 0, 0, "L")
    pdf.cell(col_process, 8, f"{summary.get('avg_mfe_losers', 0):.2f}R", 0, 1, "L")
    pdf.ln(8)

    # --- 3. CURVA DE EQUIDADE ---
    pdf.chapter_title("3. CURVA DE EQUIDADE (EVOLUCAO DO CAPITAL)")
    equity_data = analytics.get("equity_curve", [])
    if equity_data:
        pdf.set_font("helvetica", "B", 7)
        pdf.set_fill_color(240, 240, 240)
        pdf.cell(60, 6, "DATA", 1, 0, "C", True)
        pdf.cell(60, 6, "PNL DIARIO", 1, 0, "C", True)
        pdf.cell(60, 6, "SALDO ACUMULADO", 1, 1, "C", True)
        
        pdf.set_font("helvetica", "", 7)
        for row in equity_data[-15:]:
            d_str = str(row.get("data", ""))[:10]
            pnl_d = row.get("resultado_r", 0)
            acum = row.get("acumulado", 0)
            pdf.cell(60, 6, d_str, 1, 0, "C")
            pdf.set_text_color(30, 150, 30) if pnl_d >= 0 else pdf.set_text_color(200, 30, 30)
            pdf.cell(60, 6, f"{pnl_d:+.2f}R", 1, 0, "C")
            pdf.set_text_color(0,0,0)
            pdf.cell(60, 6, f"{acum:.2f}R", 1, 1, "C")
    pdf.ln(10)

    # --- 4. DIAGNOSTICO OPERACIONAL ---
    pdf.add_page()
    pdf.chapter_title("4. DIAGNOSTICO OPERACIONAL (Erros, sentimentos e acoes)")
    
    usable_w = pdf.w - 2 * pdf.l_margin
    
    # Common Errors
    pdf.set_font("helvetica", "B", 9)
    pdf.cell(0, 7, "Erros Comuns (Frequencia)", 0, 1, "L")
    err_counts = analytics.get("errors_freq", [])
    if err_counts:
        max_val = max([e['value'] for e in err_counts]) if err_counts else 1
        for row in err_counts[:5]:
            name = _clean(row["name"])[:60]
            count = int(row["value"])
            pdf.set_font("helvetica", "B", 7)
            pdf.set_text_color(80, 80, 80)
            pdf.cell(65, 5, name, 0, 0, "L")
            bar_w = (count / max_val) * 80
            pdf.set_fill_color(96, 180, 255)
            pdf.rect(pdf.get_x() + 2, pdf.get_y() + 1, bar_w, 3, 'F')
            pdf.set_x(pdf.get_x() + 85)
            pdf.cell(10, 5, f"{count}", 0, 1, "L")
    
    pdf.ln(5)
    # Stop Reasons
    pdf.set_font("helvetica", "B", 9)
    pdf.cell(0, 7, "Motivos de Stop", 0, 1, "L")
    stop_counts = analytics.get("stops_freq", [])
    if stop_counts:
        for row in stop_counts[:5]:
            pdf.set_font("helvetica", "", 8)
            pdf.cell(100, 6, f"- {_clean(row['name'])}", 0, 0, "L")
            pdf.cell(20, 6, f"{row['value']}x", 0, 1, "R")
            
    pdf.ln(5)
    # Pending Actions removed as requested
    
    pdf.ln(5)
    # Checklist PnL
    pdf.set_font("helvetica", "B", 9)
    pdf.cell(0, 7, "Performance por Score de Checklist", 0, 1, "L")
    check_data = analytics.get("checklist_pnl", [])
    if check_data:
        pdf.set_font("helvetica", "B", 7)
        pdf.set_fill_color(240, 240, 240)
        pdf.cell(30, 6, "SCORE", 1, 0, "C", True)
        pdf.cell(50, 6, "PNL ACUMULADO", 1, 1, "C", True)
        pdf.set_font("helvetica", "", 7)
        for r in check_data:
            pdf.cell(30, 6, str(r["score"]), 1, 0, "C")
            pdf.set_text_color(30, 150, 30) if r.get('resultado_r', 0) >= 0 else pdf.set_text_color(200, 30, 30)
            pdf.cell(50, 6, f"{r.get('resultado_r', 0):+.2f}R", 1, 1, "C")
            pdf.set_text_color(0, 0, 0)
    
    # --- 5. DIARIO DE LICOES ---
    pdf.add_page()
    pdf.chapter_title("5. DIARIO DE LICOES E INSIGHTS DO MENTOR")
    lesson_trades = [t for t in trades if t.get("licao_do_dia")]
    if lesson_trades:
        for t in lesson_trades[:12]:
            d_str = str(t.get('data', ''))[:10]
            pdf.set_font("helvetica", "B", 9)
            pdf.set_text_color(96, 180, 255)
            pdf.cell(0, 7, f"{d_str} | {t.get('ativo','')} | Setup: {t.get('setup','N/A')}", 0, 1, "L")
            pdf.set_font("helvetica", "I", 8)
            pdf.set_text_color(40, 40, 40)
            pdf.multi_cell(usable_w, 5, _clean(f"Licao: {t['licao_do_dia']}"), border="L")
            if t.get("mentor_suggestion"):
                pdf.set_font("helvetica", "B", 8)
                pdf.set_text_color(50, 150, 50)
                pdf.multi_cell(usable_w, 5, _clean(f"  Mentor: {t['mentor_suggestion']}"))
            pdf.ln(3)
    
    # --- 6. ANALISE DE CONTEXTO ---
    pdf.chapter_title("6. ANALISE DE CONTEXTO (DIAS, SESSOES E ATIVOS)")
    
    # By Day
    pdf.set_font("helvetica", "B", 8)
    pdf.cell(60, 7, "DIA DA SEMANA", 1, 0, "C", True)
    pdf.cell(30, 7, "PNL (R)", 1, 1, "C", True)
    pdf.set_font("helvetica", "", 8)
    for r in analytics.get("by_day", []):
        pdf.cell(60, 7, str(r.get("dia_semana_pt", r.get("day", ""))), 1, 0, "L")
        pnl = r.get("resultado_r", 0)
        pdf.set_text_color(30, 150, 30) if pnl >= 0 else pdf.set_text_color(200, 30, 30)
        pdf.cell(30, 7, f"{pnl:+.2f}R", 1, 1, "C")
        pdf.set_text_color(0, 0, 0)
    
    pdf.ln(5)
    # By Session
    pdf.set_font("helvetica", "B", 8)
    pdf.cell(60, 7, "SESSAO", 1, 0, "C", True)
    pdf.cell(30, 7, "PNL (R)", 1, 1, "C", True)
    pdf.set_font("helvetica", "", 8)
    for r in analytics.get("by_session", []):
        pdf.cell(60, 7, str(r["session"]), 1, 0, "L")
        pnl = r.get("resultado_r", 0)
        pdf.set_text_color(30, 150, 30) if pnl >= 0 else pdf.set_text_color(200, 30, 30)
        pdf.cell(30, 7, f"{pnl:+.2f}R", 1, 1, "C")
        pdf.set_text_color(0, 0, 0)

    pdf.ln(5)
    # By Asset (Context) - Now at the bottom of the section
    pdf.set_font("helvetica", "B", 8)
    pdf.cell(60, 7, "ATIVO", 1, 0, "C", True)
    pdf.cell(30, 7, "PNL (R)", 1, 1, "C", True)
    pdf.set_font("helvetica", "", 8)
    for r in analytics.get("by_asset", [])[:10]: # Expanded to 10 in PDF too
        pdf.cell(60, 7, str(r["ativo"]), 1, 0, "L")
        pnl = r.get("resultado_r", 0)
        pdf.set_text_color(30, 150, 30) if pnl >= 0 else pdf.set_text_color(200, 30, 30)
        pdf.cell(30, 7, f"{pnl:+.2f}R", 1, 1, "C")
        pdf.set_text_color(0, 0, 0)

    # --- 7. CALENDARIO DE PERFORMANCE ---
    pdf.ln(5)
    pdf.set_font("helvetica", "B", 9)
    pdf.cell(0, 7, "7. CALENDARIO DE PERFORMANCE (ULTIMOS DIAS)", 0, 1, "L")
    daily_pnl = analytics.get("daily_pnl", {})
    if daily_pnl:
        sorted_dates = sorted(daily_pnl.keys(), reverse=True)[:14]
        pdf.set_font("helvetica", "", 8)
        for d in sorted_dates:
            val = daily_pnl[d]
            color = (30, 150, 30) if val >= 0 else (200, 30, 30)
            pdf.set_text_color(*color)
            pdf.cell(40, 6, f"{d}: {val:+.2f}R", 0, 1, "L")
        pdf.set_text_color(0, 0, 0)

    # --- 8. GALERIA DE TRADES (HISTORICO) ---
    pdf.add_page()
    pdf.chapter_title("8. GALERIA DE TRADES (HISTORICO DETALHADO)")
    pdf.set_font("helvetica", "B", 7)
    pdf.set_fill_color(14, 17, 23)
    pdf.set_text_color(255, 255, 255)
    pdf.cell(20, 7, "DATA", 1, 0, "C", True)
    pdf.cell(30, 7, "ATIVO", 1, 0, "C", True)
    pdf.cell(25, 7, "SESSAO", 1, 0, "C", True)
    pdf.cell(25, 7, "PNL (R)", 1, 0, "C", True)
    pdf.cell(80, 7, "COMENTARIO / ERRO", 1, 1, "C", True)
    
    pdf.set_text_color(0, 0, 0)
    pdf.set_font("helvetica", "", 7)
    for r in trades[:35]:
        d_str = str(r.get('data', ''))[:10]
        pnl = r.get('resultado_r', 0)
        pdf.cell(20, 7, d_str, 1, 0, "C")
        pdf.cell(30, 7, _clean(r.get('ativo','')), 1, 0, "C")
        pdf.cell(25, 7, _clean(r.get('session','-')), 1, 0, "C")
        pdf.set_text_color(30, 150, 30) if pnl >= 0 else pdf.set_text_color(200, 30, 30)
        pdf.cell(25, 7, f"{pnl:+.2f}R", 1, 0, "C")
        pdf.set_text_color(0, 0, 0)
        pdf.cell(80, 7, _clean(r.get('erro_comum','') or r.get('motivo_stop','-'))[:60], 1, 1, "L")
        
        # Inclusão da Lição abaixo de cada trade
        licao = r.get('licao_do_dia') or r.get('licao') or r.get('lesson')
        if licao:
            pdf.set_font("helvetica", "I", 6)
            pdf.set_text_color(100, 100, 100)
            pdf.multi_cell(usable_w, 4, _clean(f"Licao: {licao}"), border="B")
            pdf.set_font("helvetica", "", 7)
            pdf.ln(2)

    return bytes(pdf.output())
