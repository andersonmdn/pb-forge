import type { Column, DesignerRow, DWText } from '../types';

export function resolveColBindings(cols: Column[], rows: DesignerRow[]): Column[] {
  const rm = new Map(rows.map(r => [r.id, r]));
  return cols.map(col => {
    let c = col;
    if (col.detailRowId) {
      const r = rm.get(col.detailRowId);
      if (r) c = { ...c, customY: r.y, customHeight: r.height };
    }
    if (col.headerRowId) {
      const r = rm.get(col.headerRowId);
      if (r) c = { ...c, headerCustomY: r.y, headerCustomHeight: r.height };
    }
    return c;
  });
}

export function resolveTextBindings(txts: DWText[], rows: DesignerRow[]): DWText[] {
  const rm = new Map(rows.map(r => [r.id, r]));
  return txts.map(t => {
    if (t.rowId) {
      const r = rm.get(t.rowId);
      if (r) return { ...t, y: r.y, height: r.height };
    }
    return t;
  });
}
