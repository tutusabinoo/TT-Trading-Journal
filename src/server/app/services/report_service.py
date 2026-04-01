import pandas as pd
from fpdf import FPDF
from datetime import datetime
import io

class HistoryPDF(FPDF):
    def header(self):
        self.set_font("helvetica", "B", 16)
        # Background dark style for the header
        self.set_fill_color(14, 17, 23)
        self.rect(0, 0, 297, 30, "F")
        self.set_text_color(255, 255, 255)
        self.cell(0, 10, "TT TERMINAL - HISTORICO DE TRADES", 0, 1, "C")
        self.set_font("helvetica", "", 10)
        self.set_text_color(100, 100, 100)
        self.cell(0, 10, f"Relatorio gerado em: {datetime.now().strftime('%d/%m/%Y %H:%M')}", 0, 1, "R")
        self.ln(10)

def generate_trades_pdf(trades: list) -> bytes:
    """Gera PDF de histórico de trades no estilo do Streamlit original."""
    if not trades:
        pdf = HistoryPDF(orientation="L", unit="mm", format="A4")
        pdf.add_page()
        pdf.set_font("helvetica", "B", 12)
        pdf.cell(0, 10, "Nenhum trade encontrado para este filtro.", 0, 1, "C")
        return pdf.output()

    df = pd.DataFrame(trades)
    
    # Ordem das colunas e larguras (A4 Landscape = 297mm total)
    cols_order = [
        ("data", "Data", 20),
        ("ativo", "Ativo", 25),
        ("tipo", "Direção", 15),
        ("setup", "Setup", 25),
        ("resultado_r", "Res(R)", 15),
        ("resultado_financeiro", "Res($)", 20),
        ("motivo_stop", "Motivo", 30),
        ("erro_comum", "Erro", 40),
        ("acao", "Penitência", 35),
        ("licao_do_dia", "Lição", 60)
    ]

    pdf = HistoryPDF(orientation="L", unit="mm", format="A4")
    pdf.set_margins(5, 10, 5)
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    
    pdf.set_font("helvetica", "", 8)
    pdf.set_text_color(0, 0, 0)
    
    col_widths = tuple(width for _, _, width in cols_order)
    
    with pdf.table(
        col_widths=col_widths,
        text_align="LEFT",
        v_align="TOP",
        first_row_as_headings=True,
        cell_fill_color=(240, 240, 240),
        cell_fill_mode="ROWS",
        borders_layout="HORIZONTAL_LINES",
        padding=1.5
    ) as table:
        # Header Row
        row = table.row()
        pdf.set_font("helvetica", "B", 8)
        for _, col_name, _ in cols_order:
            row.cell(col_name)
            
        # Data Rows
        pdf.set_font("helvetica", "", 8)
        for _, df_row in df.iterrows():
            row = table.row()
            for col_key, _, width in cols_order:
                val = df_row.get(col_key, "")
                
                # Formatação por tipo
                if col_key == "data":
                    val = str(val)[:10] # YYYY-MM-DD
                elif col_key == "ativo":
                    val = str(val).replace("_USDC_PERP", "")
                elif col_key in ("resultado_r", "resultado_financeiro"):
                    try:
                        fval = float(val) if val is not None else 0.0
                        val = f"{fval:.2f}"
                        if col_key == "resultado_r": val += " R"
                        else: val = f"$ {val}"
                    except: val = "0.00"
                else:
                    val = str(val) if val is not None else ""
                
                # Truncate text that is too long but keep lesson/error longer
                if col_key not in ("licao_do_dia", "erro_comum", "acao"):
                    max_chars = int(width / 1.1)
                    val = val[:max_chars] if len(val) > max_chars else val
                    
                row.cell(val)

    return pdf.output()
