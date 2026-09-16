import type { Column, DWText, DesignerRow } from '../../types';
import { DW_OBJ_Y, DW_OBJ_HEIGHT } from '../../lib/dw-coords';

export function addRow(rows: DesignerRow[], band: 'header' | 'detail'): DesignerRow[] {
  const bandRows = rows.filter(r => r.band === band);
  let nextY = DW_OBJ_Y;
  if (bandRows.length > 0) {
    const lastRow = bandRows.reduce((max, r) => (r.y + r.height > max.y + max.height ? r : max));
    nextY = lastRow.y + lastRow.height + 8;
  }
  const newRow: DesignerRow = { id: crypto.randomUUID(), band, y: nextY, height: DW_OBJ_HEIGHT + 16 };
  return [...rows, newRow];
}

export function moveRow(rows: DesignerRow[], rowId: string, newY: number): DesignerRow[] {
  return rows.map(r => r.id === rowId ? { ...r, y: Math.max(0, newY) } : r);
}

export function resizeRowH(rows: DesignerRow[], rowId: string, newH: number): DesignerRow[] {
  return rows.map(r => r.id === rowId ? { ...r, height: Math.max(16, newH) } : r);
}

export function updateRow(
  rows: DesignerRow[],
  rowId: string,
  changes: { y?: number; height?: number },
): DesignerRow[] {
  return rows.map(r => r.id === rowId ? { ...r, ...changes } : r);
}

export function deleteRow(
  rows: DesignerRow[],
  columns: Column[],
  texts: DWText[],
  rowId: string,
): { rows: DesignerRow[]; columns: Column[]; texts: DWText[] } {
  const newRows = rows.filter(r => r.id !== rowId);
  const newColumns = columns.map(col => {
    const c = { ...col };
    if (c.detailRowId === rowId) delete c.detailRowId;
    if (c.headerRowId === rowId) delete c.headerRowId;
    return c;
  });
  const newTexts = texts.map(t => t.rowId === rowId ? { ...t, rowId: undefined } : t);
  return { rows: newRows, columns: newColumns, texts: newTexts };
}
