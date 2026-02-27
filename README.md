# 📈 TT Trading Journal
> **Professional Trading Analytics & Journaling System**

O **TT Trading Journal** é um sistema de alta performance desenvolvido para traders que utilizam as metodologias de **Inner Circle Trader (ICT)** e **Smart Money Concepts (SMC)**. Este dashboard transforma dados brutos de corretoras (otimizado para Backpack) em insights acionáveis, focando na curva de patrimônio e métricas de risco real.

---

## 🚀 Funcionalidades Principais

* **Dashboard de Performance:** Curva de patrimônio (Equity Curve) suavizada com agrupamento diário para eliminar ruído visual.
* **Análise por Turnos:** Visualização de PnL consolidada por períodos (**Madrugada, Manhã, Tarde e Noite**) para identificação de janelas de lucratividade.
* **Gestão de Risco:** Cálculo automático de R (Risk/Reward) e métricas de Win Rate.
* **Histórico Detalhado:** Filtros avançados para revisão de trades passados.
* **Módulo Educacional:** Checklist de pré-execução e biblioteca de estudos (Candle Range Theory, PD Arrays).
* **Interface Profissional:** Design minimalista em Dark Mode com ícones vetoriais integrados.

## 🛠️ Stack Tecnológica

* **Linguagem:** Python 3.10+
* **Frontend/Dashboard:** [Streamlit](https://streamlit.io/)
* **Visualização de Dados:** Plotly (Customizado para Terminal Financeiro)
* **Banco de Dados:** SQLite (Portabilidade total do histórico)
* **Ícones:** Material Symbols & Bootstrap Icons

## 📦 Como Instalar e Rodar

1. **Clone o repositório:**
   ```bash
   git clone [https://github.com/tutusabinoo/TT-Trading-Journal.git](https://github.com/tutusabinoo/TT-Trading-Journal.git)
   cd TT-Trading-Journal
   ```

2. **Crie um ambiente virtual (opcional mas recomendado):**
   ```bash
   python -m venv venv
   source venv/bin/activate  # No Windows: venv\Scripts\activate
   ```

3. **Instale as dependências:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Execute o sistema:**
   ```bash
   streamlit run app.py
   ```

## 🔐 Autenticação e Privacidade

O sistema possui uma camada de login para proteção dos dados. Como este é um protótipo, a autenticação gerencia o estado da sessão localmente.

> **Nota:** O arquivo `trades.db` contém o histórico real das operações. Este repositório deve ser mantido como **Privado** para garantir a segurança das informações financeiras e estratégicas.

---
**Desenvolvido por Arthur Sabino** *Computer Science Graduate & Trader*