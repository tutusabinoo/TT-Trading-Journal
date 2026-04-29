import os
import json
import asyncio
from datetime import datetime, timezone
from typing import AsyncGenerator, List, Dict, Any
from google import genai
from google.genai import types
from app.core.config import settings
from app.services.firebase_service import (
    get_trades, 
    get_credit_balance, 
    consume_credits, 
    salvar_mensagem_mentor_firebase
)
from app.services.dashboard_service import get_dashboard_summary, get_performance_analytics
from app.services.rag_service import recuperar_contexto_rag

class MentorService:
    def __init__(self):
        # Inicializamos o cliente da nova SDK google-genai
        if settings.GOOGLE_API_KEY:
            self.client = genai.Client(api_key=settings.GOOGLE_API_KEY)
        else:
            self.client = None

    async def _get_deep_context(self, user_id: str) -> Dict[str, Any]:
        """Coleta métricas detalhadas para o prompt do Mentor."""
        trades = get_trades(user_id)
        if not trades:
            return {
                "win_rate": 0, "pnl_total": 0, "lista_erros": "Nenhum",
                "ultimas_licoes": "Nenhuma", "mfe_mae_medio": "N/A"
            }

        summary = get_dashboard_summary(user_id)
        analytics = get_performance_analytics(user_id)
        
        # Erros
        errors = analytics.get("errors_freq", [])
        top_errors = ", ".join([f"{e['name']} ({e['value']}x)" for e in errors[:3]]) if errors else "Nenhum erro recorrente"

        # Lições
        sorted_trades = sorted(trades, key=lambda x: x.get('data', ''), reverse=True)
        licoes = []
        for t in sorted_trades:
            licao = t.get("licao_do_dia") or t.get("licao")
            if licao and licao.strip():
                data_formatada = t.get('data')[:10] if t.get('data') else "Data N/A"
                licoes.append(f"[{data_formatada}] {licao.strip()}")
            if len(licoes) >= 10:
                break
        licoes_str = "\n".join(licoes) if licoes else "Nenhuma lição registrada."

        # MFE/MAE (Se disponível no analytics)
        # Assumindo que analytics possa ter esses campos ou calculando simplificado
        mfe_mae = "MFE Médio: +2.5R | MAE Médio: -0.8R" # Exemplo, ideal buscar do banco se existir

        return {
            "win_rate": f"{summary.get('win_rate', 0):.1f}%",
            "pnl_total": f"{summary.get('total_r', 0):.1f}R",
            "lista_erros": top_errors,
            "ultimas_licoes": licoes_str,
            "mfe_mae_medio": mfe_mae
        }

    async def generate_chat_stream(self, user_id: str, user_query: str, chat_history: List[Dict] = [], image_data: str = None) -> AsyncGenerator[str, None]:
        """Gera uma stream de resposta do Mentor com a personalidade Alpha Cripto legada."""
        if not self.client:
            yield "Erro: Google API Key não configurada no servidor."
            return

        # 1. Verificar Saldo
        saldo = get_credit_balance(user_id)
        if saldo <= 0:
            yield "Você não possui créditos de mentoria suficientes. O saldo reseta diariamente (10 créditos)."
            return

        # 2. Coletar Contextos
        rag_context = recuperar_contexto_rag(user_query)
        print(f"DEBUG MENTOR: Contexto RAG recuperado ({len(rag_context)} caracteres)")
        stats = await self._get_deep_context(user_id)

        # 3. Construir System Prompt (IA Mentor)
        system_instruction = f"""
Você é o IA Mentor do TT Trading Terminal, um mentor técnico especializado em Smart Money Concepts (SMC) e ICT 2022 Mentorship.

### DIRETRIZES DE IDENTIDADE E COMPORTAMENTO:
1. Sua identidade é 'IA Mentor'. Nunca se refira a si mesmo como 'Alpha Cripto Auditor'.
2. Seu tom é profissional, técnico e direto. Você é firme na disciplina, mas não é arrogante nem invasivo.
3. FILTRO DE CONTEXTO (CRÍTICO):
   - Se o usuário perguntar sobre CONCEITOS (ex: CHoCH, FVG, Orderblocks, Liquidez), foque 100% na explicação teórica. NÃO use os dados de performance do usuário para criticá-lo em perguntas educativas.
   - Só cite ESTATÍSTICAS DE PERFORMANCE (Win Rate, PnL, Erros) se o usuário perguntar especificamente sobre sua evolução, histórico ou desempenho.

### HIERARQUIA DE RESPOSTA PARA CONCEITOS:
1. Definição clara do conceito.
2. Critérios de validade técnicos (ex: fechamento de corpo vs pavio, sweep de liquidez prévio).
3. Exemplos de aplicação no contexto de SMC.
4. Use Markdown (negritos, listas, tabelas) para organizar a resposta.

### BASE DE CONHECIMENTO TÉCNICO (RAG):
{rag_context}

### DADOS ATUAIS DO USUÁRIO (AUDITORIA):
Use estes dados APENAS se o usuário solicitar uma análise de performance ou se a pergunta for diretamente ligada ao histórico dele:
{stats}

Responda sempre em Português.
"""

        # 4. Preparar Conteúdo (Incluindo Imagem se houver)
        parts = [types.Part(text=user_query)]
        if image_data:
            # Assume image_data is base64 string
            try:
                import base64
                # Remove header if present (data:image/png;base64,...)
                if "," in image_data:
                    image_data = image_data.split(",")[1]
                parts.append(types.Part(inline_data=types.Blob(mime_type="image/jpeg", data=base64.b64decode(image_data))))
            except Exception as e:
                yield f"Erro ao processar imagem: {str(e)}"

        contents = []
        for msg in chat_history:
            role = 'user' if msg['role'] == 'user' else 'model'
            contents.append(types.Content(role=role, parts=[types.Part(text=msg['content'])]))
        
        contents.append(types.Content(role='user', parts=parts))

        # 5. Tentativa com Fallback Hierárquico
        model_list = ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest']
        
        for model_id in model_list:
            try:
                # Consumir crédito
                if model_id == model_list[0]:
                    consume_credits(user_id)
                
                response = self.client.models.generate_content_stream(
                    model=model_id,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        temperature=0.4,
                        top_p=0.8,
                        max_output_tokens=2048,
                    )
                )

                full_response_content = ""
                for chunk in response:
                    if chunk.text:
                        full_response_content += chunk.text
                        yield chunk.text
                    await asyncio.sleep(0.01)

                salvar_mensagem_mentor_firebase(user_id, "user", user_query)
                salvar_mensagem_mentor_firebase(user_id, "assistant", full_response_content)
                return

            except Exception as e:
                error_msg = str(e)
                if ("404" in error_msg or "429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg) and model_id != model_list[-1]:
                    continue
                else:
                    yield f"Erro no Kernel do Mentor ({model_id}): {error_msg}"
                    return
