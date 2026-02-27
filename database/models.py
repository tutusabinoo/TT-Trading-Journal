from datetime import date
from sqlalchemy import Column, Date, Float, Integer, String, Text, Index
from sqlalchemy.orm import declarative_base

Base = declarative_base()

class ConfigSettings(Base):
    __tablename__ = "config_settings"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    tamanho_banca_usd = Column(Float, nullable=False, default=10000.0)
    risco_pct = Column(Float, nullable=False, default=1.0)
    valor_risco_usd = Column(Float, nullable=False, default=100.0)

class Account(Base):
    __tablename__ = "accounts"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nome = Column(String(100), nullable=False)
    tamanho_banca_usd = Column(Float, nullable=False, default=10000.0)
    risco_pct = Column(Float, nullable=False, default=1.0)
    valor_risco_usd = Column(Float, nullable=False, default=100.0)

class Trade(Base):
    __tablename__ = "trades"
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    conta_id = Column(Integer, nullable=True, index=True) # ForeignKey for Account
    data = Column(Date, nullable=False, default=date.today)
    ativo = Column(String(50), nullable=False, index=True)
    tipo = Column(String(10), nullable=False) # Long/Short
    setup = Column(String(100), nullable=True, index=True)
    resultado_r = Column(Float, nullable=False)
    playbook_score = Column(Integer, nullable=True)
    mfe_r = Column(Float, nullable=True)
    mae_r = Column(Float, nullable=True)
    status_be = Column(String(10), nullable=True) # "BE" ou None
    motivo_stop = Column(String(50), nullable=True)
    erro_comum = Column(String(50), nullable=True)
    licao_do_dia = Column(Text, nullable=True)
    erro_psicologico = Column(Text, nullable=True)
    imagem_url = Column(String(255), nullable=True)
    resultado_financeiro = Column(Float, nullable=True) # Agora aceita nulo!
    pnl_bruto = Column(Float, nullable=True) # Novo: PnL Bruto
    taxas_fees = Column(Float, nullable=True) # Novo: Taxas/Fees
    importado_csv = Column(Integer, nullable=True, default=0)
    opened_at_iso = Column(String(50), nullable=True)
    exchange_trade_id = Column(String(100), nullable=True)
    acao_concluida = Column(Integer, nullable=True, default=0)
    acao = Column(String(200), nullable=True)

    __table_args__ = (
        Index("idx_ativo_data", "ativo", "data"),
    )