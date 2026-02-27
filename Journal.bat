@echo off
title Abrindo meu Diario de Trade
:: Navega ate a pasta do projeto (ajuste o caminho abaixo se for diferente)
cd C:\Users\re049808\Documents\TT Journal

:: Ativa o ambiente virtual (ajuste se sua pasta nao se chamar .venv)
call .venv\Scripts\activate

:: Inicia o Streamlit
python -m streamlit run app.py

pause