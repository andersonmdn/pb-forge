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

pb-forge is a **browser tool** for PowerBuilder developers with three views:

1. **Forge** — three-step wizard: paste column names → fill headers/MAX → generate PB markup
2. **Designer** — free visual editor: drag, resize, and position DataWindow objects freely
3. **Analyzer** — statistical analysis of `.srd` files to detect naming and geometry patterns

Both Forge and Designer support two entry workflows:
- **Create from scratch** — paste column names → edit → export
- **Import existing DataWindow** — from `.srd` file or pasted DW code → edit → export

## Source Structure

```
src/
├── App.tsx                           — orchestrator (~194 lines); UI state + view composition
├── hooks/
│   └── useDataWindowState.ts         — all domain state + operations + history
├── types/
│   └── index.ts                      — shared types (Column, ColumnGroup, DWText, DesignerRow, …)
├── lib/
│   ├── calculator.ts                 — width/x calculation (PBU)
│   ├── config.ts                     — CalculatorConfig persistence (localStorage)
│   ├── dw-column-importer.ts         — import from PB source code / .srd file
│   ├── dw-coords.ts                  — PBU↔CSS conversion, constants, group geometry
│   ├── exporter.ts                   — JSON export, clipboard, download
│   ├── generator.ts                  — PB DataWindow markup generation
│   ├── parser.ts                     — parse plain column names list
│   ├── persistence.ts                — full state persistence (localStorage)
│   ├── project-io.ts                 — import/export JSON project files (ProjectFile format)
│   ├── row-bindings.ts               — resolve DesignerRow bindings → Column/DWText geometry
│   └── version.ts                    — APP_VERSION constant
├── components/
│   ├── analyzer/
│   │   ├── PatternAnalyzer.tsx       — analyzer view (file upload, worker coordination, results)
│   │   ├── DistributionCard.tsx
│   │   ├── FrequencyBar.tsx
│   │   ├── PatternCard.tsx
│   │   └── ProgressView.tsx
│   ├── designer/
│   │   ├── Designer.tsx              — designer view orchestrator
│   │   ├── DesignerCanvas.tsx        — drag/resize canvas (free positioning)
│   │   ├── DesignerCodeModal.tsx     — generated markup display modal
│   │   ├── DesignerImportModal.tsx   — import .srd / DW code modal
│   │   ├── DesignerLayers.tsx        — layers/selection panel
│   │   └── DesignerProperties.tsx    — properties panel (geometry, alignment, row binding)
│   ├── forge/
│   │   ├── StepOne.tsx               — input step (names / DW code / .srd file tabs)
│   │   ├── StepTwo.tsx               — edit step (header, maxChars, alignment, groups)
│   │   └── StepThree.tsx             — output step (copy / download generated code)
│   ├── AlignPopover.tsx              — alignment picker (shared: Forge + Designer)
│   ├── ConfirmDialog.tsx             — reusable confirmation dialog
│   ├── GroupEditPopover.tsx          — group title/alignment editor (shared: Preview + Designer)
│   ├── Preview.tsx                   — visual preview with resize handles (shared: Forge + Designer)
│   ├── SettingsModal.tsx             — CalculatorConfig editor modal
│   ├── Toolbar.tsx                   — top bar (view switch, new, import, export, settings)
│   └── VersionBadge.tsx              — fixed version badge (bottom-right)
└── analyzer/
    ├── aggregator.ts                 — object-by-object metric aggregation
    ├── geometry-analyzer.ts          — x/y/width/height distribution analysis
    ├── naming-analyzer.ts            — naming convention extraction
    ├── pattern-detector.ts           — recurring pattern detection
    ├── reporter.ts                   — aggregator → human-readable profile
    ├── streaming-parser.ts           — character-by-character .srd parser (shared with importer)
    ├── types.ts                      — analyzer-specific types (CompanyProfile, BandReport, …)
    ├── worker-protocol.ts            — Web Worker message types
    └── worker.ts                     — Web Worker: orchestrates parse + aggregate + report
```

## State Management

Domain state lives in `useDataWindowState` (`src/hooks/useDataWindowState.ts`). UI state lives in `App.tsx`.

**`useDataWindowState(config)`** owns:
- `columns: Column[]` — single source of truth for DataWindow columns
- `groups: ColumnGroup[]` — group header definitions
- `texts: DWText[]` — autonomous text objects
- `rows: DesignerRow[]` — visual band regions (Designer only; never generate PB code)
- `undoStack / redoStack: AppSnapshot[]` — `AppSnapshot = { columns, groups, texts, rows }`
- All 50+ operation handlers (CRUD, geometry, alignment, undo/redo)
- Auto-save effect (localStorage via `persistence.ts`)
- Keyboard shortcuts effect (Ctrl+Z / Ctrl+Y)
- `result: string` — live-generated PB markup (useMemo)

**`App.tsx`** owns:
- `activeView: 'forge' | 'analyzer' | 'designer'`
- `config: CalculatorConfig` — persisted separately via `config.ts`
- `settingsOpen`, `confirmNew` — modal/dialog visibility
- `importLabel` — UI-only import source label

**`pushSnapshot()`** — call before any reversible mutation; snapshot includes all four domain arrays.

**Row bindings** (`lib/row-bindings.ts`): `resolveColBindings(cols, rows)` and `resolveTextBindings(txts, rows)` derive Column/DWText geometry from DesignerRow Y/Height before passing to `generate()`.

## Core Types (`src/types/index.ts`)

```ts
type PBAlignment = 0 | 1 | 2 | 3; // Left / Right / Center / Justify

interface CalculatorConfig {
  xStart: number;     // default 73 PBU
  widthFactor: number; // default 47 PBU/char
  xGap: number;        // default 0
}

interface ColumnGroup {
  id: string;
  title: string;
  columnIds: string[];      // IDs das Column abrangidas
  alignment: PBAlignment;   // do text(band=header) do grupo; padrão 2 (Center)
  customX?: number;         // PBU; se ausente, derivado dos membros
  customY?: number;         // PBU; padrão DW_OBJ_Y
  customWidth?: number;     // PBU; se ausente, derivado dos membros
  customHeight?: number;    // PBU; padrão DW_OBJ_HEIGHT
}

interface Column {
  id: string; name: string; header: string; maxChars: string;
  width: number | null;    // PBU — calculated or customWidth
  x: number | null;        // PBU — cumulative or customX
  mockValue?: string;
  textAlignment?: PBAlignment;    // header band; padrão 2 (Center)
  columnAlignment?: PBAlignment;  // detail band; padrão 0 (Left)
  widthMode?: 'auto' | 'custom';  // undefined == 'auto' (backward compat)
  customWidth?: number;    // PBU; only used when widthMode === 'custom'
  customX?: number;        // PBU; preserves original X from imported DataWindow
  customY?: number;        // PBU; detail band Y; padrão DW_OBJ_Y
  customHeight?: number;   // PBU; detail band height; padrão DW_OBJ_HEIGHT
  headerCustomX?: number;  // PBU; independent header X; se ausente, herda do detail X
  headerCustomY?: number;  // PBU; independent header Y
  headerCustomWidth?: number;
  headerCustomHeight?: number;
  hasHeader?: boolean;     // false = coluna sem text(band=header); undefined = tem header
  detailRowId?: string;    // ID da DesignerRow que rege Y/Height do detail
  headerRowId?: string;    // ID da DesignerRow que rege Y/Height do header
}

interface DWText {
  id: string; name: string; text: string;
  band: 'header' | 'detail';
  x: number; y: number; width: number; height: number; // PBU
  alignment?: PBAlignment;
  rowId?: string;           // ID da DesignerRow que rege Y/Height deste texto
}

interface DesignerRow {
  id: string;
  band: 'header' | 'detail';
  y: number;       // PBU — borda superior
  height: number;  // PBU — altura da região
  // DesignerRows NEVER generate PB code — they only govern Y/Height of bound objects
}
```

## Width Calculation (`calculator.ts:recalculate()`)

- `widthMode === 'custom'` → use `col.customWidth`; if `col.customX` set, use it as X instead of cumulative
- otherwise → `Math.max(header.length, parseInt(maxChars)) * config.widthFactor`
- `x` is cumulative from `config.xStart`; gaps via `config.xGap`
- Invalid columns (no header, no maxChars, no customWidth) produce `width: null, x: null` and do not advance `x`
- `hasHeader === false` columns: valid if `maxChars` is set; width = `maxChars * widthFactor`

## Coordinate System (`src/lib/dw-coords.ts`)

- Preview/Designer render PBU values as CSS px via `DW_SCALE_X = 0.207` (horizontal), `DW_SCALE_Y = 0.32` (vertical)
- `toCssX/toCssWidth` convert PBU → CSS; `fromCssX/fromCssWidth` do the inverse (used during drag/resize)
- `DW_MIN_COLUMN_WIDTH = 47` is the resize floor (1 character width)
- `DW_OBJ_Y = 8`, `DW_OBJ_HEIGHT = 64` — default Y and height for all objects
- `DW_HEADER_Y_WITH_GROUP` — header Y offset when group band is present

## Forge Flow (Data Flow)

1. **StepOne** (`components/forge/StepOne.tsx`) — three tabs:
   - *Nomes*: user pastes column names → `parser.ts:parseColumns()` returns `Column[]`
   - *Código DW*: user pastes DataWindow code → `dw-column-importer.ts:importFromText()` returns `ImportResult`
   - *Arquivo .SRD*: user drops `.srd` file → `dw-column-importer.ts:importFromFile()` reads + parses → `ImportResult`
2. **StepTwo** (`components/forge/StepTwo.tsx`) — user edits `header` and `maxChars`; `calculator.ts:recalculate()` derives `width` and `x`
3. **Preview** (`components/Preview.tsx`) — visual editor; user can drag column right-borders to resize
4. **StepThree** (`components/forge/StepThree.tsx`) — `generator.ts:generate()` produces PB markup; `exporter.ts` handles clipboard/download

## Designer View

**Designer** (`components/designer/Designer.tsx`) orchestrates:
- `DesignerCanvas.tsx` — drag/resize interaction, visual rendering of all objects
- `DesignerLayers.tsx` — selection panel listing all objects
- `DesignerProperties.tsx` — geometry, alignment, row binding editor for selected object
- `DesignerCodeModal.tsx` — shows generated markup
- `DesignerImportModal.tsx` — imports .srd or DW code

**Object types in Designer**: `Column` (detail + header pair), `ColumnGroup`, `DWText`, `DesignerRow`.

**Drag interaction** (`DesignerCanvas.tsx`):
- `mousedown` on object → calls `onObjectMoveStart()` (pushes snapshot + locks auto-sized columns to custom)
- `mousemove` on document → converts CSS delta to PBU, calls appropriate move handler
- `mouseup` → clears drag state

**Resize interaction**: same pattern using `onResizeStart()` and resize handlers per object type.

## Preview (Forge)

**Resize** (`Preview.tsx`):
- Each `pb-cell` renders a `pb-resize-handle` div (5px wide, right edge)
- `mousedown` → calls `onColumnResizeStart()` (pushes snapshot) + begins drag
- `mousemove` on `document` → converts CSS delta to PBU, calls `onColumnWidthChange(colId, pbu)`
- `mouseup` → clears drag state; tooltip shows live PBU value during drag
- Double-click on handle → calls `onColumnResetToAuto(colId)`

**Alignment** (`Preview.tsx`):
- Clicking a header or detail cell opens an alignment popover
- Calls `onColumnAlignmentChange(colId, field, value)` where `field` is `'textAlignment'` or `'columnAlignment'`

**Group band** (`Preview.tsx`):
- When `groups.length > 0`, an extra "Grupo" band renders above the Header band
- `computeGroupGeometry(group, columns)` derives X/width from leftmost and rightmost member columns
- Clicking a group cell opens `GroupEditPopover` (title, alignment, delete)

## Persistence

**State** (`src/lib/persistence.ts`): saves `{ columns, groups, texts, rows }` to `localStorage['pb-forge-state']`. `width`/`x` are excluded (recalculated on load). Fields absent from old saves default safely.

**Config** (`src/lib/config.ts`): saves `CalculatorConfig` separately to `localStorage['pb-forge-config']`.

**Project files** (`src/lib/project-io.ts`): `readProjectFile(file)` reads and validates `.json` project files; handles `ProjectFile` versions 1–5 with UUID remapping for groups. Toolbar uses this for JSON import.

## Export / Import

**Export** (`exporter.ts`): `exportProject()` produces `version: 5` JSON including `widthMode`, `customWidth`, `customX`, custom geometry, `groups[]`, `texts[]`, and `rows[]`.

**Import** (`project-io.ts`): accepts versions 1–5; older versions default missing fields safely (no groups → `[]`, no texts → `[]`, no rows → `[]`).

**PB Source Import** (`dw-column-importer.ts`):
- `importFromText(text, opts)` / `importFromFile(file, opts)` — public API
- Extracts columns from `column(band=detail)`, headers from `text(band=header)`, standalone texts from unmatched `text(band=*)` objects
- Associates headers to columns by nearest X position (tolerance = 47 PBU)
- `inferMaxFromColumnType(type)` — `char(N)` / `varchar(N)` → `"N"`; numeric types → `""`
- All imported columns get `widthMode: 'custom'`, `customWidth`, `customX` — geometry preserved exactly

## Generator (`src/lib/generator.ts`)

- `generate(columns, groups, texts)` — emits all PB objects joined by `'\n'`
- `generateGroupText(group, columns)` — `text(band=header)` spanning member columns; `font.weight="700"`
- When groups exist, regular headers shift to `y=DW_HEADER_Y_WITH_GROUP`
- `generateAutonomousText(text)` — emits `DWText` objects (band=header or detail)
- Only `x`, `width`, `alignment`, `name`, and `header`/`text` are dynamic; all other PB attributes are hardcoded

## SRD Parser (`src/analyzer/streaming-parser.ts`)

- Scans text character-by-character, depth-tracking parentheses
- Recognizes: `text(` → `kind: 'text'`, `column(` → `kind: 'column'`, `column=(` → `kind: 'column-def'`
- Emits `ParsedObject` with `kind`, `band`, and a `props: Map<string,string>` built by `PROP_REGEX`
- `PROP_REGEX = /(\w[\w.]*)\s*=\s*(?:"([^"]*)"|([\S]+))/g` — handles quoted and unquoted values
- Handles UTF-16 LE/BE BOM detection in `importFromFile`

## Deployment

GitHub Actions (`.github/workflows/deploy.yml`) runs `npm ci && npm run build` on push to `master` and deploys `./dist` to GitHub Pages at `https://andersonmdn.github.io/pb-forge/`. The Vite base path is `/pb-forge/` (configured in `vite.config.ts`).

## Notes

- UI text and comments are in **Portuguese**.
- Styling uses custom CSS properties (dark theme, Catppuccin-inspired) in `src/styles/` — no CSS framework.
- TypeScript strict mode is on; avoid `any`.
- `CalculatorConfig` constants can be changed by the user via the Settings modal; changes trigger a global `recalculate()` inside `useDataWindowState`.
- `generator.ts` emits hardcoded PB attributes (y, height, border, font, etc.) — only `x`, `width`, `alignment`, `name`, and `header`/`text` are dynamic per object.
- `DesignerRow` objects **never** generate PB code — they only govern the Y and height of bound Column/DWText objects via row bindings resolved in `lib/row-bindings.ts`.
