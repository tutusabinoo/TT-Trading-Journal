#!/bin/bash

# Exit on error
set -e

echo "🚀 Iniciando deploy do TT Trading Terminal..."

# Git updates
echo "📥 Buscando atualizações do Git..."
git checkout frontend-para-react
git pull origin frontend-para-react

# Prepare environment
mkdir -p logs

# Build and start containers
echo "🏗️ Construindo e subindo containers..."
docker-compose up --build -d

# Cleanup
echo "🧹 Limpando imagens órfãs..."
docker image prune -f

echo "✅ Deploy finalizado com sucesso!"
echo "🌐 Acesse o sistema na porta 80."
