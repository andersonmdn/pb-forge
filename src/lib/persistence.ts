import type { Column, ColumnGroup, DWText, DesignerRow, PBAlignment } from '../types';
import { recalculate } from './calculator';

const STORAGE_KEY = 'pb-forge-state';

interface SavedGroup {
  id: string;
  title: string;
  columnIds: string[];
  alignment: PBAlignment;
  customX?: number;
  customY?: number;
  customWidth?: number;
  customHeight?: number;
}

interface SavedText {
  id: string;
  name: string;
  text: string;
  band: 'header' | 'detail';
  x: number;
  y: number;
  width: number;
  height: number;
  alignment?: PBAlignment;
}

interface SavedRow {
  id: string;
  band: 'header' | 'detail';
  y: number;
  height: number;
}

interface SavedState {
  version: 1;
  columns: {
    id: string;
    name: string;
    header: string;
    maxChars: string;
    mockValue?: string;
    textAlignment?: PBAlignment;
    columnAlignment?: PBAlignment;
    widthMode?: 'auto' | 'custom';
    customWidth?: number;
    customX?: number;
    customY?: number;
    customHeight?: number;
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
    hasHeader?: boolean;
  }[];
  groups?: SavedGroup[];
  texts?: SavedText[];
  rows?: SavedRow[];
}

export function saveState(
  columns: Column[],
  groups: ColumnGroup[],
  texts: DWText[] = [],
  rows: DesignerRow[] = [],
): void {
  const state: SavedState = {
    version: 1,
    columns: columns.map(({
      id, name, header, maxChars, mockValue, textAlignment, columnAlignment,
      widthMode, customWidth, customX, customY, customHeight,
      headerCustomX, headerCustomY, headerCustomWidth, headerCustomHeight,
      hasHeader,
    }) => ({
      id,
      name,
      header,
      maxChars,
      ...(mockValue !== undefined ? { mockValue } : {}),
      ...(textAlignment !== undefined ? { textAlignment } : {}),
      ...(columnAlignment !== undefined ? { columnAlignment } : {}),
      ...(widthMode !== undefined ? { widthMode } : {}),
      ...(customWidth !== undefined ? { customWidth } : {}),
      ...(customX !== undefined ? { customX } : {}),
      ...(customY !== undefined ? { customY } : {}),
      ...(customHeight !== undefined ? { customHeight } : {}),
      ...(headerCustomX !== undefined ? { headerCustomX } : {}),
      ...(headerCustomY !== undefined ? { headerCustomY } : {}),
      ...(headerCustomWidth !== undefined ? { headerCustomWidth } : {}),
      ...(headerCustomHeight !== undefined ? { headerCustomHeight } : {}),
      ...(hasHeader === false ? { hasHeader: false } : {}),
    })),
    ...(groups.length > 0 ? {
      groups: groups.map(g => ({
        id: g.id,
        title: g.title,
        columnIds: g.columnIds,
        alignment: g.alignment,
        ...(g.customX !== undefined ? { customX: g.customX } : {}),
        ...(g.customY !== undefined ? { customY: g.customY } : {}),
        ...(g.customWidth !== undefined ? { customWidth: g.customWidth } : {}),
        ...(g.customHeight !== undefined ? { customHeight: g.customHeight } : {}),
      })),
    } : {}),
    ...(texts.length > 0 ? { texts } : {}),
    ...(rows.length > 0 ? { rows } : {}),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // localStorage pode estar bloqueado em alguns contextos; ignora silenciosamente
  }
}

export function loadState(): { columns: Column[]; groups: ColumnGroup[]; texts: DWText[]; rows: DesignerRow[] } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as unknown;
    if (!isValidSavedState(state)) return null;

    const columnIdSet = new Set(state.columns.map(c => c.id));
    const columns: Column[] = state.columns.map(col => ({
      id: col.id,
      name: col.name,
      header: col.header,
      maxChars: col.maxChars,
      mockValue: col.mockValue,
      textAlignment: col.textAlignment,
      columnAlignment: col.columnAlignment,
      widthMode: col.widthMode,
      customWidth: col.customWidth,
      customX: col.customX,
      customY: col.customY,
      customHeight: col.customHeight,
      headerCustomX: col.headerCustomX,
      headerCustomY: col.headerCustomY,
      headerCustomWidth: col.headerCustomWidth,
      headerCustomHeight: col.headerCustomHeight,
      hasHeader: col.hasHeader,
      width: null,
      x: null,
    }));

    const groups: ColumnGroup[] = (state.groups ?? [])
      .map(g => ({
        id: g.id,
        title: g.title,
        columnIds: g.columnIds.filter(id => columnIdSet.has(id)),
        alignment: g.alignment,
        customX: g.customX,
        customY: g.customY,
        customWidth: g.customWidth,
        customHeight: g.customHeight,
      }))
      .filter(g => g.columnIds.length > 0);

    const texts: DWText[] = (state.texts ?? []).filter(isValidSavedText);
    const rows: DesignerRow[] = (state.rows ?? []).filter(isValidSavedRow);

    return { columns: recalculate(columns), groups, texts, rows };
  } catch {
    return null;
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignora
  }
}

function isValidSavedState(value: unknown): value is SavedState {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (obj['version'] !== 1) return false;
  if (!Array.isArray(obj['columns'])) return false;
  return (obj['columns'] as unknown[]).every(
    col =>
      typeof col === 'object' &&
      col !== null &&
      typeof (col as Record<string, unknown>)['name'] === 'string' &&
      typeof (col as Record<string, unknown>)['header'] === 'string' &&
      typeof (col as Record<string, unknown>)['maxChars'] === 'string'
  );
}

function isValidSavedText(value: unknown): value is SavedText {
  if (typeof value !== 'object' || value === null) return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t['id'] === 'string' &&
    typeof t['name'] === 'string' &&
    typeof t['text'] === 'string' &&
    (t['band'] === 'header' || t['band'] === 'detail') &&
    typeof t['x'] === 'number' &&
    typeof t['y'] === 'number' &&
    typeof t['width'] === 'number' &&
    typeof t['height'] === 'number'
  );
}

function isValidSavedRow(value: unknown): value is SavedRow {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r['id'] === 'string' &&
    (r['band'] === 'header' || r['band'] === 'detail') &&
    typeof r['y'] === 'number' &&
    typeof r['height'] === 'number'
  );
}
