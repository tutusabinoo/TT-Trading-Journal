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

    async def _get_deep_context(self, user_id: str) -> str:
        """Coleta métricas e as últimas 10 lições do usuário."""
        trades = get_trades(user_id)
        if not trades:
            return "O usuário ainda não possui trades registrados."

        # 1. Métricas Quantitativas
        summary = get_dashboard_summary(user_id)
        analytics = get_performance_analytics(user_id)
        
        win_rate = summary.get("win_rate", 0)
        total_r = summary.get("total_r", 0)
        expectancy = summary.get("expectancy", 0)
        errors = analytics.get("errors_freq", [])
        
        top_errors = ", ".join([f"{e['name']} ({e['value']}x)" for e in errors[:3]]) if errors else "Nenhum erro recorrente"

        # 2. Lições Profundas (Últimas 10)
        sorted_trades = sorted(trades, key=lambda x: x.get('data', ''), reverse=True)
        licoes = []
        for t in sorted_trades:
            licao = t.get("licao_do_dia") or t.get("licao")
            if licao and licao.strip():
                data_formatada = t.get('data')[:10] if t.get('data') else "Data N/A"
                licoes.append(f"[{data_formatada}] {licao.strip()}")
            if len(licoes) >= 10:
                break
        
        licoes_str = "\n".join(licoes) if licoes else "Nenhuma lição registrada nas últimas operações."

        contexto = (
            f"--- PERFORMANCE QUANTITATIVA ---\n"
            f"- Win Rate: {win_rate:.1f}%\n"
            f"- PnL Total: {total_r:.1f}R\n"
            f"- Expectativa Matemática: {expectancy:.2f}R por trade\n"
            f"- Erros mais frequentes: {top_errors}\n\n"
            f"--- ÚLTIMAS 10 LIÇÕES DO DIÁRIO ---\n"
            f"{licoes_str}"
        )
        return contexto

    async def generate_chat_stream(self, user_id: str, user_query: str, chat_history: List[Dict] = []) -> AsyncGenerator[str, None]:
        """Gera uma stream de resposta do Mentor com contexto profundo e RAG usando Gemini 2.0 Flash."""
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
        deep_context = await self._get_deep_context(user_id)

        # 3. Construir System Prompt
        system_instruction = (
            "Você é o 'Alpha Cripto', um Mentor de Trading de elite e Auditor Institucional especializado na metodologia ICT (Inner Circle Trader) e SMC. "
            "Seu tom é profissional, direto, analítico e rigoroso. "
            "Você NÃO é um assistente genérico. Você é um mentor que exige disciplina operacional.\n\n"
            "DIRETRIZES DE RESPOSTA:\n"
            "1. Use o CONHECIMENTO TÉCNICO (RAG) fornecido para fundamentar conceitos como FVG, MSS, Liquidez e AMD.\n"
            "2. Analise o HISTÓRICO DO USUÁRIO. Se ele estiver com Win Rate baixo ou repetindo erros das 'Últimas 10 Lições', confronte-o de forma técnica.\n"
            "3. Use formatação Markdown (negrito, listas) para facilitar a leitura no terminal.\n\n"
            f"--- CONHECIMENTO TÉCNICO (RAG) ---\n{rag_context}\n\n"
            f"--- CONTEXTO DO TRADER (HISTÓRICO & DIÁRIO) ---\n{deep_context}"
        )

        # 4. Preparar Conteúdo (Histórico + Query Atual)
        contents = []
        for msg in chat_history:
            role = 'user' if msg['role'] == 'user' else 'model'
            contents.append(types.Content(role=role, parts=[types.Part(text=msg['content'])]))
        
        contents.append(types.Content(role='user', parts=[types.Part(text=user_query)]))

        # 5. Executar Stream com Gemini 2.0 Flash
        try:
            # Consumir crédito no início da stream
            consume_credits(user_id)
            
            response = self.client.models.generate_content_stream(
                model='gemini-2.0-flash',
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
                # A latência do 2.0 é baixa, mas mantemos o pequeno sleep para suavidade no frontend
                await asyncio.sleep(0.01)

            # 6. Salvar no Banco
            salvar_mensagem_mentor_firebase(user_id, "user", user_query)
            salvar_mensagem_mentor_firebase(user_id, "assistant", full_response_content)

        except Exception as e:
            yield f"Erro no Kernel do Mentor (2.0): {str(e)}"
