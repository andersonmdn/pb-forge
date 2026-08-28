import type { Column, PBAlignment } from '../types';
import { recalculate } from './calculator';

const STORAGE_KEY = 'pb-forge-state';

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
  }[];
}

export function saveState(columns: Column[]): void {
  const state: SavedState = {
    version: 1,
    columns: columns.map(({ id, name, header, maxChars, mockValue, textAlignment, columnAlignment, widthMode, customWidth, customX }) => ({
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
    })),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // localStorage pode estar bloqueado em alguns contextos; ignora silenciosamente
  }
}

export function loadState(): Column[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as unknown;
    if (!isValidSavedState(state)) return null;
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
      width: null,
      x: null,
    }));
    return recalculate(columns);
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
