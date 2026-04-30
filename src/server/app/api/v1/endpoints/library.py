from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any, List
import os
from app.core.auth import get_current_user

router = APIRouter()

@router.get("/institutional-content")
async def get_institutional_content(current_user: dict = Depends(get_current_user)):
    """
    Recupera e formata o conteúdo de Análise Institucional do arquivo conhecimento_IA.txt.
    """
    from pathlib import Path
    
    # Resolvendo o caminho absoluto a partir deste arquivo (src/server/app/api/v1/endpoints/library.py)
    # library.py -> endpoints -> v1 -> api -> app -> server -> src -> TT-Trading-Journal
    base_dir = Path(__file__).resolve().parent.parent.parent.parent.parent.parent.parent
    file_path = base_dir / "openAPI's" / "conhecimento_IA.txt"
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail=f"Arquivo de conhecimento não encontrado em: {file_path}")
        
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    tabela_final = ""
    if "Título\tTrecho\tMódulo" in content:
        content, tabela_final = content.split("Título\tTrecho\tMódulo", 1)
        tabela_final = "Título\tTrecho\tMódulo\n" + tabela_final

    episodes = content.split("📝")
    formatted_episodes = []
    
    for ep in episodes:
        ep = ep.strip()
        if not ep:
            continue
        
        lines = ep.split('\n')
        title = "📝 " + lines[0].strip()
        body_text = "\n".join(lines[1:]).strip()
        
        formatted_body = ""
        for line in body_text.split("\n"):
            # Headers numéricos (ex: 1. A Hierarquia)
            if len(line) > 2 and line[0].isdigit() and line[1:3] == ". ":
                formatted_body += f"\n#### {line}\n\n"
            # Linhas enfatizadas antes dos dois pontos
            elif ":" in line and not line.startswith("http") and len(line.split(":")[0]) < 50:
                parts = line.split(":", 1)
                formatted_body += f"**{parts[0]}**:{parts[1]}\n\n"
            elif line.startswith("Resumo Central"):
                formatted_body += f"**{line}**\n\n"
            else:
                formatted_body += f"{line}\n\n"
                
        is_key_concept = any(kw in title.lower() for kw in ["order block", "fair value gap", "liquidez", "liquidity", "fvg"])
        
        formatted_episodes.append({
            "title": title,
            "body": formatted_body.strip(),
            "isKeyConcept": is_key_concept
        })

    return {
        "episodes": formatted_episodes,
        "dictionary": tabela_final.strip() if tabela_final else None
    }
