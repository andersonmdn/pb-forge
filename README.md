# pb-forge

**PowerBuilder Forge** — Editor visual de DataWindow para PowerBuilder.

Ferramenta web que gera código DataWindow a partir de definições de colunas. Na versão 2.0, o Preview deixou de ser apenas uma visualização: agora é um editor visual onde você pode redimensionar colunas diretamente na pré-visualização.

## Como usar

1. **Etapa 1** — Cole a lista de colunas (uma por linha ou separadas por vírgula)
2. **Etapa 2** — Configure o cabeçalho (`Header`) e o tamanho máximo de caracteres (`Máx. Chars`) de cada coluna
3. **Preview** — Arraste a borda direita de qualquer coluna para ajustar a largura visualmente
4. **Etapa 3** — Copie ou baixe o código DataWindow gerado

## Funcionalidades

- Geração automática de `text(band=header)` e `column(band=detail)` com posições e larguras calculadas em unidades PowerBuilder (PBU)
- **Editor visual de largura**: redimensione colunas arrastando a borda direita no Preview
- **Modo Custom vs Auto**: colunas redimensionadas manualmente ficam em modo `Custom`; um clique restaura o cálculo automático
- **Undo / Redo** para operações de resize (`Ctrl+Z` / `Ctrl+Y`)
- Alinhamento independente de cabeçalho (`H.Align`) e coluna (`D.Align`) por popover
- Valores de mock configuráveis por coluna para simulação no Preview
- Reordenação de colunas via arrastar e soltar
- Configurações de constantes (`xStart`, `widthFactor`, `xGap`) via modal
- Exportar/importar projeto como JSON (versões 1 e 2 suportadas)
- Persistência automática no `localStorage`

## Site

https://andersonmdn.github.io/pb-forge/

## Stack

- React 18 + TypeScript
- Vite
- Deploy automático via GitHub Actions → GitHub Pages
