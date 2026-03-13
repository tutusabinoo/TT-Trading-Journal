# 📈 TT Trading Journal

<div align="center">
  <h3>Ecossistema completo de gestão e mentoria para Traders e Hodlers</h3>
</div>

---

## 1. Visão Geral do Produto

O **TT Trading Journal** é um ecossistema abrangente desenvolvido para traders, investidores de longo prazo (hodlers) e mentores operacionais. A plataforma oferece uma transição fluida e contínua entre dois mundos principais:
- **Modo Trader**: Funciona como um diário operacional de alta precisão focado em gestão de risco, acompanhamento diário das execuções, análise probabilística dos setups e diário de aprendizados (lições do dia).
- **Modo Hodler**: Voltado para gestão de patrimônio e investimentos de longo prazo, com recursos de meta de alocação de ativos e mecanismos dinâmicos de rebalanceamento de carteiras.

A união destes dois módulos em um só ambiente, auxiliada por Inteligência Artificial (AI Mentor) e gestão educacional (Módulo de Mentoria), transforma a ferramenta não apenas em um rastreador de resultados, mas sim em uma máquina de acompanhamento da evolução profissional e financeira do investidor.

---

## 2. Arquitetura do Sistema

O projeto é estruturado em componentes modulares garantindo facilidade de manutenção e escalabilidade. 

**Stack Tecnológica:**
- 🎨 **Frontend**: Streamlit (Interface em Python puro, com UIs interativas e dashboards dinâmicos analíticos).
- 🗄️ **Backend/Database**: Firebase/Firestore para autenticação, banco de dados NoSQL robusto e seguro baseado na nuvem.
- 🤖 **IA Mentor**: Integração com Modelos de Inteligência Artificial (Generative AI como OpenAI / Gemini) para mentoria contextual em tempo real.
- ⚡ **Dados de Mercado / Cotações**: API da KuCoin garantindo integração dinâmica com os preços dos ativos de criptomoedas em tempo real.

**Estrutura de Pastas e Módulos:**
- 📂 `views/`: Telas e componentes visuais do Streamlit (ex: `dashboard.py`, `mentor.py`, `hodler_dashboard.py`, `accounts.py`, `educational.py`).
- 📂 `modules/`: Conectores e lógicas consolidadas de gerenciamento geral e acesso ao banco (ex: `database_manager.py`).
- 📂 `logic/`: Núcleo duro de regras de negócio estritas. Abriga as calculadoras operacionais e lógica de APIs em tempo real (ex: `calculator.py` para cálculos de risco, `macro_calendar.py`, `prices.py`).
- 📂 `database/`: Conexão direta de baixo nível com a arquitetura de persistência do Firebase e definições rigorosas dos modelos das requisições (ex: `firebase_manager.py`, `models.py`).

---

## 3. Funcionalidades Principais (Módulo Trader)

O centro nervoso focado no operacional de curto prazo e na correta execução com gestão de risco absoluta:

- 💼 **Gestão de Múltiplas Contas e Subcontas:** Alternância dinâmica entre diferentes carteiras operacionais (ex: Conta Fondeada, Conta Pessoal, etc).
- 🧮 **Calculadora de Risco (1R) e Lote Automático:** Dimensionamento da mão dinâmico baseado no percentual de risco 1R estipulado, com cálculo automático do lote ideal perante o tamanho da conta.
- ✅ **Checklist de Probabilidade:** Confluência das regras estipuladas por estratégia e validador do trade unificado com o **Diário de Trades** e registro das fundamentais "Lições do Dia".
- ⚠️ **Sistema de Ações Corretivas (Penalidades):** Sistema disciplinar inteligente guiado por quebras de regras ("Motivos de Stop"). Ao fugir do plano, impõe travas operacionais e ações corretivas obrigatórias para ganho de foco técnico.
- 📈 **Biblioteca de conteúdos:** Sistema de biblioteca onde está disponível ao aluno resumos com imagens e textos de todas as aulas do curso/mentoria para estudo e consulta individual.

---

## 4. Funcionalidades Principais (Módulo Hodler)

Ferramental institucional destinado à custódia e visão ampla do capital patrimonial:

- 🎯 **Configuração de Carteira Ideal (Alocação %):** Definição de metas percentuais customizadas ativo por ativo para construção de um portfólio defensivo sólido.
- ⚖️ **Dashboard de Rebalanceamento:** Comparação inteligente da "Exposição Atual" vs. a "Meta Desejada". Aponta de forma exata e visual o que deve ser comprado ou vendido para manter o prumo estipulado para o longo prazo.
- 📈 **Histórico de Evolução Patrimonial e Benchmark:** Gráfico comparativo de desempenho atrelado à rentabilidade macro, contrapondo sua evolução real com o par universal BTC (Bitcoin) como benchmark de oportunidade.
- 🔗 **Integração Dinâmica de Preços:** Recebimento direto por requisição via API da KuCoin trazendo o reflexo do patrimônio líquido flutuante em tempo real no app.

---

## 5. Módulo de Mentoria (Multi-User/Admin)

Plataforma unificada para educadores, gestores e alunos, consolidando a aplicação didática:

- 🎓 **Gestão de Alunos e Mentores (Sistema White Label):** Organização das hierarquias em formato Multi-Tenant onde um administrador orienta vários traders ativamente.
- 🤝 **Compartilhamento de Histórico Didático:** Distribuição de trades reais, setups e análises com fins instrucionais.
- 👁️ **Acesso Direto ao Dashboard Individual:** O mentor transita internamente pela conta de cada aluno no painel especial; dessa forma, é possível investigar métricas, gargalos comportamentais, corrigir lotes distorcidos ou sugerir aprimoramentos customizados diretamente.

---

## 6. Inteligência Artificial (IA Mentor)

Um autêntico tutor virtual altamente preparado na disciplina teórica empregada na sala usando arquitetura **RAG (Retrieval-Augmented Generation)**:

- 🧠 O **IA Mentor** lê seus conhecimentos diretamente de arquivos bases `.txt` estruturados internamente (ex: conceitos fundadores do Smart Money Concepts e ICT).
- Ao analisar trades diários do indivíduo baseados no que ele acabou de postar no jornal ou em perguntas abertas que foram encaminhadas, a IA invoca a teoria e correlaciona a resposta com base unicamente no *método de aprovação do mentor humano*, fornecendo correções de alto nível e consistentes sob a ótica operacional defendida no programa.
- O conteúdo lido pelo **IA Mentor** será posteriormente alterado para a transcrição/resumo das aulas da mentoria do cliente (mentor) tornando-a em um mentor especializado no seu curso 24/7

---

## 7. Configuração e Instalação

Siga os requisitos abaixo para instanciar, modificar ou inspecionar o código do projeto na sua máquina de desenvolvimento local:

### ⚙️ Pré-requisitos & Dependências

A aplicação foi escrita para ambientes **Python**. Instale todas as referências do gerenciador de pacotes a partir do `requirements.txt`:

```bash
pip install -r requirements.txt
```
> Obs.: As dependências principais contemplam pacotes como `streamlit`, `pandas`, `firebase-admin`, `google-generativeai`.

### 🔑 Variáveis de Ambiente (`.env`)

Crie o arquivo `.env` localizado na raiz e popule-o com o descritivo de conexões aos ambientes Cloud do Firebase Auth/DB e IA:

```env
FIREBASE_API_KEY="AIzaSyDT..."
FIREBASE_AUTH_DOMAIN="seu_app.firebaseapp.com"
FIREBASE_PROJECT_ID="projeto-foo"
FIREBASE_STORAGE_BUCKET="bucket.app"
FIREBASE_SENDER_ID="12345..."
FIREBASE_APP_ID="1:..."
GEMINI_API_KEY="AIzaSy..."  # Integração GenAI para o IA Mentor
```
*Observação de Segurança: Assegure a hospedagem integral e correta do certificado de chaves `serviceAccountKey.json` fornecida pelo Google Cloud.*

### 🚀 Rodando o Sistema Localmente

Após validar as bibliotecas de ambiente virtual e as variáveis carregadas localmente em sua sessão `cmd` / `powershell`:

```bash
streamlit run app.py
```
A partir desse comando a interface inicializará um localhost via porta web `http://localhost:8501`.

---

<div align="center">
  <i>"Domine seu risco, gerencie sua vida e deixe a probabilidade conduzir o resultado."</i>
</div>
