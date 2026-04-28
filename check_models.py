import google.generativeai as genai
import os
from dotenv import load_dotenv

# Carrega as variáveis de ambiente (onde está sua GOOGLE_API_KEY)
load_dotenv()

api_key = os.getenv("GOOGLE_API_KEY")
genai.configure(api_key=api_key)

print("--- Modelos Disponíveis para sua Chave ---")
try:
    for m in genai.list_models():
        if 'generateContent' in m.supported_generation_methods:
            print(f"ID: {m.name} | Display Name: {m.display_name}")
except Exception as e:
    print(f"Erro ao listar modelos: {e}")