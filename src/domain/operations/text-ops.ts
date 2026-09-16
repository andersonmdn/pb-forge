import type { Column, ColumnGroup, DWText, PBAlignment } from '../../types';
import { DW_OBJ_Y, DW_OBJ_HEIGHT, DW_HEADER_Y_WITH_GROUP } from '../../lib/dw-coords';

export function addText(
  texts: DWText[],
  groups: ColumnGroup[],
  columns: Column[],
  band: 'header' | 'detail',
): DWText[] {
  const hasGroups = groups.length > 0;
  let nextY = DW_OBJ_Y;

  if (band === 'header') {
    for (const t of texts.filter(t => t.band === 'header')) nextY = Math.max(nextY, t.y + t.height + 8);
    for (const g of groups) {
      const gy = g.customY ?? DW_OBJ_Y;
      const gh = g.customHeight ?? DW_OBJ_HEIGHT;
      nextY = Math.max(nextY, gy + gh + 8);
    }
    for (const col of columns.filter(c => c.x !== null)) {
      const hy = col.headerCustomY ?? (hasGroups ? DW_HEADER_Y_WITH_GROUP : DW_OBJ_Y);
      const hh = col.headerCustomHeight ?? DW_OBJ_HEIGHT;
      nextY = Math.max(nextY, hy + hh + 8);
    }
  } else {
    for (const t of texts.filter(t => t.band === 'detail')) nextY = Math.max(nextY, t.y + t.height + 8);
    for (const col of columns.filter(c => c.x !== null)) {
      const cy = col.customY ?? DW_OBJ_Y;
      const ch = col.customHeight ?? DW_OBJ_HEIGHT;
      nextY = Math.max(nextY, cy + ch + 8);
    }
  }

  const n = texts.length + 1;
  const newText: DWText = {
    id: crypto.randomUUID(),
    name: `st_texto_${n}_t`,
    text: `Texto ${n}`,
    band,
    x: 73,
    y: nextY,
    width: 300,
    height: DW_OBJ_HEIGHT,
    alignment: 0,
  };
  return [...texts, newText];
}

export function moveText(texts: DWText[], textId: string, newX: number, newY: number): DWText[] {
  return texts.map(t =>
    t.id === textId ? { ...t, x: Math.max(0, newX), y: Math.max(0, newY) } : t,
  );
}

export function resizeTextW(texts: DWText[], textId: string, newW: number): DWText[] {
  return texts.map(t => t.id === textId ? { ...t, width: Math.max(47, newW) } : t);
}

export function resizeTextH(texts: DWText[], textId: string, newH: number): DWText[] {
  return texts.map(t => t.id === textId ? { ...t, height: Math.max(16, newH) } : t);
}

export function setTextGeometry(
  texts: DWText[],
  textId: string,
  changes: Partial<Pick<DWText, 'x' | 'y' | 'width' | 'height'>>,
): DWText[] {
  return texts.map(t => t.id === textId ? { ...t, ...changes } : t);
}

export function deleteText(texts: DWText[], textId: string): DWText[] {
  return texts.filter(t => t.id !== textId);
}

export function changeText(texts: DWText[], textId: string, field: 'text' | 'name', value: string): DWText[] {
  return texts.map(t => t.id === textId ? { ...t, [field]: value } : t);
}

export function setTextAlignment(texts: DWText[], textId: string, value: PBAlignment): DWText[] {
  return texts.map(t => t.id === textId ? { ...t, alignment: value } : t);
}

export function setTextRow(texts: DWText[], textId: string, rowId: string | undefined): DWText[] {
  return texts.map(t => t.id === textId ? { ...t, rowId } : t);
}
