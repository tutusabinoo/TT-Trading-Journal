#!/bin/bash

# Exit on error
set -e

echo "🚀 Iniciando orquestração do TT Trading Terminal..."

# 1. Verificações de Segurança
echo "🔍 Validando dependências críticas..."

if [ ! -f "src/server/serviceAccountKey.json" ]; then
    echo "❌ ERRO: src/server/serviceAccountKey.json não encontrado!"
    echo "Certifique-se de que a credencial do Firebase está no local correto antes de prosseguir."
    exit 1
fi

echo "✅ Credenciais do Firebase detectadas."

# 2. Preparar ambiente
mkdir -p logs

# 3. Orquestração Docker V2
echo "🏗️ Construindo e subindo containers (Docker V2)..."
docker compose up --build -d

# 4. Limpeza
echo "🧹 Limpando imagens órfãs e caches..."
docker image prune -f

echo "✅ Orquestração finalizada com sucesso!"
echo "🌐 Acesse o sistema na porta 80."
