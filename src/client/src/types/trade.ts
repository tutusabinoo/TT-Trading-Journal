export const TRADE_TYPE_MARKER = true;

export interface Trade {
  id: string;
  ativo: string;
  direcao: string; // 'BUY' | 'SELL' ou 'LONG' | 'SHORT'
  data: string;    // ISO Date
  
  // Nomes solicitados pelo usuário (Alinhamento Frontend)
  session?: string;
  mfe?: number;
  mae?: number;
  pnl?: number;
  pnl_usd?: number;
  valor_risco_r?: number;

  // Campos originais do Banco/Python (Compatibilidade)
  sessao?: string;
  mfe_r?: number;
  mae_r?: number;
  resultado_r?: number;
  tipo?: string;
  resultado_financeiro?: number;
  licao?: string;
  
  setup?: string;
  status_be?: string;
  motivo_stop?: string;
  erro_comum?: string;
  licao_do_dia?: string;
  imagem_url?: string;
  conta_id?: string;
  opened_at_iso?: string;
  acao?: string;
  acao_concluida?: number;
  sentimento?: string;
  checklist_score?: number;
  resultado_usd_calc?: number;
  resultado_usd?: number;
  mentor_suggestion?: string;
  feedback_date?: string;
}
