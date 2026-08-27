# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server (http://localhost:5173)
npm run build     # Type-check then bundle → /dist
npm run preview   # Serve the production build locally
```

No test framework is configured.

## Architecture

pb-forge is a **three-step browser tool** for PowerBuilder developers. It converts column names into PowerBuilder DataWindow `text`/`column` markup.

**Data flow:**
1. **StepOne** — user pastes column names → `parser.ts:parseColumns()` validates and returns `Column[]`
2. **StepTwo** — user fills `header` and `maxChars` per column → `calculator.ts:recalculate()` derives `width` and `x` (pixel position)
3. **StepThree** — `generator.ts:generate()` produces the PB markup string; `exporter.ts` handles clipboard copy and `.txt` download

**Core type** (`src/types/index.ts`):
```ts
interface Column { name; header; maxChars; width; x }
```

**Width formula** (`calculator.ts`): `Math.max(header.length, parseInt(maxChars)) * 47` per column; `x` is cumulative.

**State** lives entirely in `App.tsx` via `useState`; child components receive values + callbacks as props.

## Deployment

GitHub Actions (`.github/workflows/deploy.yml`) runs `npm ci && npm run build` on push to `master` and deploys `./dist` to GitHub Pages at `https://andersonmdn.github.io/pb-forge/`. The Vite base path is `/pb-forge/` (configured in `vite.config.ts`).

## Notes

- UI text and comments are in **Portuguese**.
- Styling uses custom CSS properties (dark theme, Catppuccin-inspired) in `src/index.css` — no CSS framework.
- TypeScript strict mode is on; avoid `any`.
