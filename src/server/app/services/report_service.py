import pandas as pd
from fpdf import FPDF
from datetime import datetime
import io

class HistoryPDF(FPDF):
    def header(self):
        if self.page_no() == 1:
            self.set_fill_color(14, 17, 23)
            self.rect(0, 0, 297, 30, "F")
            self.set_text_color(96, 180, 255)
            self.set_font("helvetica", "B", 20)
            self.set_xy(10, 8)
            self.cell(0, 10, "TT TERMINAL - TRADE HISTORY", 0, 1, "L")
            self.set_font("helvetica", "B", 8)
            self.set_text_color(100, 100, 100)
            self.set_xy(10, 18)
            self.cell(0, 5, "COMPLETE AUDIT LOG", 0, 1, "L")
            self.ln(15)

    def footer(self):
        self.set_y(-15)
        self.set_font("helvetica", "I", 8)
        self.set_text_color(120, 120, 120)
        self.cell(0, 10, f"TT Trading Journal | {datetime.now().strftime('%d/%m/%Y')} | Pagina {self.page_no()}", 0, 0, "C")

def generate_trades_pdf(trades: list) -> bytes:
    """Gera PDF de histórico de trades com visual profissional."""
    if not trades:
        pdf = HistoryPDF(orientation="L", unit="mm", format="A4")
        pdf.add_page()
        pdf.set_font("helvetica", "B", 12)
        pdf.cell(0, 20, "Nenhum trade encontrado para este filtro.", 0, 1, "C")
        return pdf.output()

    df = pd.DataFrame(trades)
    
    cols_order = [
        ("data", "DATA", 22),
        ("ativo", "ATIVO", 28),
        ("setup", "SETUP", 25),
        ("resultado_r", "PNL (R)", 18),
        ("erro_comum", "ERRO OPERACIONAL", 45),
        ("acao", "ACAO CORRETIVA", 45),
        ("licao_do_dia", "LICAO APRENDIDA", 95)
    ]

    pdf = HistoryPDF(orientation="L", unit="mm", format="A4")
    pdf.set_margins(10, 15, 10)
    pdf.add_page()
    
    pdf.set_font("helvetica", "", 8)
    pdf.set_text_color(0, 0, 0)
    
    col_widths = tuple(width for _, _, width in cols_order)
    
    with pdf.table(
        col_widths=col_widths,
        text_align="LEFT",
        v_align="TOP",
        first_row_as_headings=True,
        cell_fill_color=(245, 248, 252),
        cell_fill_mode="ROWS",
        borders_layout="HORIZONTAL_LINES",
        padding=2
    ) as table:
        # Header Row
        row = table.row()
        pdf.set_font("helvetica", "B", 8)
        pdf.set_text_color(50, 50, 50)
        for _, col_name, _ in cols_order:
            row.cell(col_name)
            
        # Data Rows
        pdf.set_font("helvetica", "", 8)
        pdf.set_text_color(0, 0, 0)
        for _, df_row in df.iterrows():
            row = table.row()
            for col_key, _, width in cols_order:
                val = df_row.get(col_key, "")
                
                if col_key == "data":
                    try: val = pd.to_datetime(val).strftime("%d/%m/%Y")
                    except: val = str(val)[:10]
                elif col_key == "ativo":
                    val = str(val).replace("_USDC_PERP", "")
                elif col_key == "resultado_r":
                    try:
                        fval = float(val) if val is not None else 0.0
                        val = f"{fval:+.2f} R"
                    except: val = "0.00 R"
                else:
                    val = str(val) if val is not None else ""
                
                row.cell(val)

    return pdf.output()
