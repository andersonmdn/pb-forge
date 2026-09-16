import type { ColumnGroup, PBAlignment } from '../../types';

export function createGroup(
  groups: ColumnGroup[],
  title: string,
  columnIds: string[],
  alignment: PBAlignment,
): ColumnGroup[] {
  const newGroup: ColumnGroup = { id: crypto.randomUUID(), title, columnIds, alignment };
  return [...groups, newGroup];
}

export function updateGroup(
  groups: ColumnGroup[],
  id: string,
  changes: Partial<Pick<ColumnGroup, 'title' | 'columnIds' | 'alignment'>>,
): ColumnGroup[] {
  return groups.map(g => g.id === id ? { ...g, ...changes } : g);
}

export function deleteGroup(groups: ColumnGroup[], id: string): ColumnGroup[] {
  return groups.filter(g => g.id !== id);
}

export function moveGroup(groups: ColumnGroup[], groupId: string, newX: number, newY: number): ColumnGroup[] {
  return groups.map(g =>
    g.id === groupId ? { ...g, customX: Math.max(0, newX), customY: Math.max(0, newY) } : g,
  );
}

export function resizeGroupW(groups: ColumnGroup[], groupId: string, newW: number): ColumnGroup[] {
  return groups.map(g =>
    g.id === groupId ? { ...g, customWidth: Math.max(47, newW) } : g,
  );
}

export function resizeGroupH(groups: ColumnGroup[], groupId: string, newH: number): ColumnGroup[] {
  return groups.map(g =>
    g.id === groupId ? { ...g, customHeight: Math.max(16, newH) } : g,
  );
}

export function setGroupGeometry(
  groups: ColumnGroup[],
  groupId: string,
  changes: { customX?: number; customY?: number; customWidth?: number; customHeight?: number },
): ColumnGroup[] {
  return groups.map(g => g.id === groupId ? { ...g, ...changes } : g);
}
