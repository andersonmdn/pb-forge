# pb-forge

**PowerBuilder Forge** — Editor visual de DataWindow para PowerBuilder.

Ferramenta web que gera código DataWindow a partir de definições de colunas, e também importa DataWindows existentes a partir de arquivos `.srd` ou código colado diretamente. O Preview é um editor visual onde você pode redimensionar colunas arrastando as bordas.

## Como usar

### Fluxo 1 — Criar do zero

1. **Etapa 1 › Nomes** — Cole a lista de colunas (uma por linha ou separadas por vírgula)
2. **Etapa 2** — Configure o cabeçalho (`Header`) e o tamanho máximo de caracteres (`Máx.`) de cada coluna
3. **Preview** — Ajuste visualmente larguras arrastando a borda direita de cada coluna
4. **Etapa 3** — Copie ou baixe o código DataWindow gerado

### Fluxo 2 — Importar DataWindow existente

1. **Etapa 1 › Código DW** — Cole o código completo da DataWindow
   — ou —
   **Etapa 1 › Arquivo .SRD** — Arraste ou selecione o arquivo `.srd`
2. O PB Forge extrai automaticamente: nome, cabeçalho, `MAX`, largura, posição X e alinhamentos
3. **Preview** — Ajuste o que for necessário
4. **Etapa 3** — Exporte o código atualizado

## Funcionalidades

- Geração automática de `text(band=header)` e `column(band=detail)` com posições e larguras calculadas em unidades PowerBuilder (PBU)
- **Grupos de Header**: crie grupos que abrangem múltiplas colunas; cada grupo gera um `text(band=header)` adicional acima dos headers normais, com título, alinhamento e geometria derivados automaticamente
- **Importação de DataWindow** a partir de código colado ou arquivo `.srd` (UTF-8, UTF-16 LE/BE)
  - Extrai nome, cabeçalho, largura, X e alinhamentos dos objetos visuais
  - Preenche `MAX` automaticamente a partir do `type=` da definição: `char(N)` → MAX = N; tipos numéricos deixados em branco
  - Associa cabeçalhos às colunas por proximidade de posição X
  - Preserva geometria original como modo `Custom`
- **Editor visual de largura**: redimensione colunas arrastando a borda direita no Preview
- **Modo Custom vs Auto**: colunas com largura manual ficam em modo `Custom`; duplo clique na borda restaura o cálculo automático
- **Undo / Redo** para resize, alinhamento e operações de grupo (`Ctrl+Z` / `Ctrl+Y`)
- **Alinhamento diretamente no Preview**: clique em qualquer célula de header ou detalhe para alterar o alinhamento via popover
- Alinhamento independente de cabeçalho (`H.Align`) e coluna (`D.Align`) por popover
- Valores de mock configuráveis por coluna para simulação no Preview
- Reordenação de colunas via arrastar e soltar
- Configurações de constantes (`xStart`, `widthFactor`, `xGap`) via modal
- Exportar/importar projeto como JSON (versões 1, 2 e 3 suportadas)
- Persistência automática no `localStorage`

## Site

https://andersonmdn.github.io/pb-forge/

## Stack

- React 18 + TypeScript
- Vite
- Deploy automático via GitHub Actions → GitHub Pages
