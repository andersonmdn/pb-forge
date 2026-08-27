# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server (http://localhost:5173)
npm run build     # Type-check then bundle → /dist
npm run preview   # Serve the production build locally
```

No test framework is configured. Validate changes with `npm run build` (runs `tsc` then Vite).

## Architecture

pb-forge is a **three-step browser tool** for PowerBuilder developers that converts column definitions into PowerBuilder DataWindow `text`/`column` markup. As of v2.0, the Preview is an interactive visual editor.

**Data flow:**
1. **StepOne** — user pastes column names → `parser.ts:parseColumns()` returns `Column[]`
2. **StepTwo** — user fills `header` and `maxChars` → `calculator.ts:recalculate()` derives `width` and `x` (PBU)
3. **Preview** — visual DataWindow editor; user can drag column right-borders to resize
4. **StepThree** — `generator.ts:generate()` produces PB markup; `exporter.ts` handles clipboard/download

**Core type** (`src/types/index.ts`):
```ts
interface Column {
  id; name; header; maxChars;
  width: number | null;   // PBU — calculated or customWidth
  x: number | null;       // PBU — cumulative position
  mockValue?;
  textAlignment?: PBAlignment;   // header band (0=Left 1=Right 2=Center 3=Justify)
  columnAlignment?: PBAlignment; // detail band
  widthMode?: 'auto' | 'custom'; // undefined == 'auto' (backward compat)
  customWidth?: number;          // PBU; only used when widthMode === 'custom'
}
```

**Width calculation** (`calculator.ts:recalculate()`):
- `widthMode === 'custom'` → use `col.customWidth`
- otherwise → `Math.max(header.length, parseInt(maxChars)) * config.widthFactor` (default 47 PBU/char)
- `x` is cumulative from `config.xStart` (default 73 PBU); gaps via `config.xGap` (default 0)
- Invalid columns (empty header or maxChars) produce `width: null, x: null` and do not advance `x`

**Coordinate system** (`src/lib/dw-coords.ts`):
- Preview renders PBU values as CSS px via `DW_SCALE_X = 0.207` (horizontal), `DW_SCALE_Y = 0.32` (vertical)
- `toCssX/toCssWidth` convert PBU → CSS; `fromCssX/fromCssWidth` do the inverse (used during resize)
- `DW_MIN_COLUMN_WIDTH = 47` is the resize floor (1 character width)

**State** lives entirely in `App.tsx`:
- `columns: Column[]` — single source of truth; passed down as props + callbacks
- `undoStack / redoStack: Column[][]` — tracks resize operations only; Ctrl+Z / Ctrl+Y
- `config: CalculatorConfig` — `xStart`, `widthFactor`, `xGap`; persisted to localStorage

**Resize interaction** (`Preview.tsx`):
- Each `pb-cell` renders a `pb-resize-handle` div (5px wide, right edge)
- `mousedown` on handle → calls `onColumnResizeStart()` (pushes to undo stack) + begins drag
- `mousemove` on `document` → converts CSS delta to PBU, calls `onColumnWidthChange(colId, pbu)`
- `mouseup` → clears drag state; a tooltip shows the live PBU value during drag
- Double-click on handle → calls `onColumnResetToAuto(colId)`

**Persistence** (`src/lib/persistence.ts`): saves all Column fields except `width`/`x` to `localStorage['pb-forge-state']`. Recalculates on load. Fields absent from old saves default safely (`widthMode` absent → auto).

**Export/Import** (`exporter.ts` / `importer.ts`):
- Export produces `version: 2` JSON including `widthMode` and `customWidth`
- Import accepts both version 1 (pre-v2, no widthMode → auto) and version 2
- `generator.ts` is not modified — it already uses `col.width` directly

**App version** (`src/lib/version.ts`): single source of truth for `APP_VERSION`; consumed by `VersionBadge.tsx` (fixed bottom-right).

## Deployment

GitHub Actions (`.github/workflows/deploy.yml`) runs `npm ci && npm run build` on push to `master` and deploys `./dist` to GitHub Pages at `https://andersonmdn.github.io/pb-forge/`. The Vite base path is `/pb-forge/` (configured in `vite.config.ts`).

## Notes

- UI text and comments are in **Portuguese**.
- Styling uses custom CSS properties (dark theme, Catppuccin-inspired) in `src/index.css` — no CSS framework.
- TypeScript strict mode is on; avoid `any`.
- `CalculatorConfig` constants can be changed by the user via the Settings modal; changes trigger a global `recalculate()`.
- `generator.ts` emits hardcoded PB attributes (y, height, border, font, etc.) — only `x`, `width`, `alignment`, `name`, and `header` are dynamic.
