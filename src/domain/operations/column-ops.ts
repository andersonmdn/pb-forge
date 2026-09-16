import type { Column, ColumnGroup, PBAlignment, CalculatorConfig } from '../../types';
import { recalculate, recalculateXPositions } from '../../lib/calculator';
import { DW_MIN_COLUMN_WIDTH } from '../../lib/dw-coords';

export function changeColumn(
  columns: Column[],
  index: number,
  field: 'name' | 'header' | 'maxChars' | 'mockValue',
  value: string,
  config: CalculatorConfig,
): Column[] {
  const updated = columns.map((col, i) => (i === index ? { ...col, [field]: value } : col));
  const needsRecalc = field === 'header' || field === 'maxChars';
  return needsRecalc ? recalculate(updated, config) : updated;
}

export function pasteColumn(
  columns: Column[],
  startIndex: number,
  field: 'header' | 'maxChars' | 'mockValue',
  lines: string[],
  config: CalculatorConfig,
): Column[] {
  const updated = columns.map((col, i) => {
    const lineIndex = i - startIndex;
    if (lineIndex < 0 || lineIndex >= lines.length) return col;
    return { ...col, [field]: lines[lineIndex] };
  });
  return recalculate(updated, config);
}

export function addColumn(columns: Column[], atIndex: number, config: CalculatorConfig): Column[] {
  const name = `nova_coluna_${columns.length + 1}`;
  const newCol: Column = { id: crypto.randomUUID(), name, header: '', maxChars: '', width: null, x: null };
  const updated = [...columns.slice(0, atIndex), newCol, ...columns.slice(atIndex)];
  return recalculate(updated, config);
}

export function addColumnNoHeader(columns: Column[], atIndex: number, config: CalculatorConfig): Column[] {
  const name = `nova_coluna_${columns.length + 1}`;
  const newCol: Column = { id: crypto.randomUUID(), name, header: '', maxChars: '', width: null, x: null, hasHeader: false };
  const updated = [...columns.slice(0, atIndex), newCol, ...columns.slice(atIndex)];
  return recalculate(updated, config);
}

export function removeColumn(
  columns: Column[],
  groups: ColumnGroup[],
  index: number,
  config: CalculatorConfig,
): { columns: Column[]; groups: ColumnGroup[] } {
  const removedId = columns[index].id;
  const newGroups = groups
    .map(g => ({ ...g, columnIds: g.columnIds.filter(id => id !== removedId) }))
    .filter(g => g.columnIds.length > 0);
  return { columns: recalculate(columns.filter((_, i) => i !== index), config), groups: newGroups };
}

export function duplicateColumn(columns: Column[], index: number, config: CalculatorConfig): Column[] {
  const src = columns[index];
  const copy: Column = { ...src, id: crypto.randomUUID(), name: `${src.name}_copia` };
  const updated = [...columns.slice(0, index + 1), copy, ...columns.slice(index + 1)];
  return recalculate(updated, config);
}

export function setColumnAlignmentByIndex(
  columns: Column[],
  index: number,
  field: 'textAlignment' | 'columnAlignment',
  value: PBAlignment,
): Column[] {
  return columns.map((col, i) => (i === index ? { ...col, [field]: value } : col));
}

export function setColumnAlignmentById(
  columns: Column[],
  colId: string,
  field: 'textAlignment' | 'columnAlignment',
  value: PBAlignment,
): Column[] {
  return columns.map(col => col.id === colId ? { ...col, [field]: value } : col);
}

export function clearColumnAlignment(
  columns: Column[],
  colId: string,
  field: 'textAlignment' | 'columnAlignment',
): Column[] {
  return columns.map(col => {
    if (col.id !== colId) return col;
    const updated = { ...col };
    delete updated[field];
    return updated;
  });
}

export function changeColumnById(
  columns: Column[],
  id: string,
  field: 'name' | 'header' | 'maxChars' | 'mockValue',
  value: string,
  config: CalculatorConfig,
): Column[] {
  const updated = columns.map(col => col.id === id ? { ...col, [field]: value } : col);
  const needsRecalc = field === 'header' || field === 'maxChars';
  return needsRecalc ? recalculate(updated, config) : updated;
}

export function setColumnWidth(
  columns: Column[],
  colId: string,
  newWidthPBU: number,
  config: CalculatorConfig,
): Column[] {
  const resizedIndex = columns.findIndex(col => col.id === colId);
  const updated = columns.map((col, idx) => {
    if (col.id === colId) return { ...col, widthMode: 'custom' as const, customWidth: newWidthPBU };
    if (idx > resizedIndex) return { ...col, customX: undefined };
    return col;
  });
  return recalculate(updated, config);
}

export function reorderColumns(newColumns: Column[], config: CalculatorConfig): Column[] {
  return recalculate(newColumns, config);
}

export function addColumnHeader(columns: Column[], colId: string): Column[] {
  return columns.map(col => col.id === colId ? { ...col, hasHeader: undefined } : col);
}

export function removeColumnHeader(columns: Column[], colId: string): Column[] {
  return columns.map(col => {
    if (col.id !== colId) return col;
    return {
      ...col,
      hasHeader: false,
      headerCustomX: undefined,
      headerCustomY: undefined,
      headerCustomWidth: undefined,
      headerCustomHeight: undefined,
    };
  });
}

export function deleteColumn(
  columns: Column[],
  groups: ColumnGroup[],
  colId: string,
  config: CalculatorConfig,
): { columns: Column[]; groups: ColumnGroup[] } {
  const newGroups = groups
    .map(g => ({ ...g, columnIds: g.columnIds.filter(id => id !== colId) }))
    .filter(g => g.columnIds.length > 0);
  return { columns: recalculate(columns.filter(c => c.id !== colId), config), groups: newGroups };
}

export function changeColumnWidth(
  columns: Column[],
  colId: string,
  newWidthPBU: number,
  config: CalculatorConfig,
): Column[] {
  const resizedIndex = columns.findIndex(col => col.id === colId);
  const updated = columns.map((col, idx) => {
    if (col.id === colId) return { ...col, widthMode: 'custom' as const, customWidth: newWidthPBU };
    if (idx > resizedIndex) return { ...col, customX: undefined };
    return col;
  });
  return recalculate(updated, config);
}

export function recalculateColumnX(columns: Column[], config: CalculatorConfig): Column[] {
  return recalculate(recalculateXPositions(columns), config);
}

export function resetColumnToAuto(columns: Column[], colId: string, config: CalculatorConfig): Column[] {
  const updated = columns.map(col =>
    col.id === colId ? { ...col, widthMode: 'auto' as const, customWidth: undefined } : col,
  );
  return recalculate(updated, config);
}

export function lockAutoColumns(columns: Column[]): Column[] {
  const hasAuto = columns.some(c => c.widthMode !== 'custom' && c.x !== null && c.width !== null);
  if (!hasAuto) return columns;
  return columns.map(col => {
    if (col.widthMode === 'custom') return col;
    if (col.x === null || col.width === null) return col;
    return { ...col, widthMode: 'custom' as const, customX: col.x, customWidth: col.width };
  });
}

export function moveColumn(
  columns: Column[],
  colId: string,
  newX: number,
  newY: number,
  config: CalculatorConfig,
): Column[] {
  return recalculate(
    columns.map(col => {
      if (col.id !== colId) return col;
      return {
        ...col,
        widthMode: 'custom' as const,
        customX: Math.max(0, newX),
        customWidth: col.customWidth ?? col.width ?? undefined,
        customY: Math.max(0, newY),
        ...(col.hasHeader !== false ? { headerCustomX: Math.max(0, newX) } : {}),
      };
    }),
    config,
  );
}

export function moveColumnHeader(
  columns: Column[],
  colId: string,
  newX: number,
  newY: number,
  config: CalculatorConfig,
): Column[] {
  return recalculate(
    columns.map(col => {
      if (col.id !== colId) return col;
      if (col.hasHeader === false) {
        return { ...col, headerCustomX: Math.max(0, newX), headerCustomY: Math.max(0, newY) };
      }
      return {
        ...col,
        headerCustomX: Math.max(0, newX),
        headerCustomY: Math.max(0, newY),
        widthMode: 'custom' as const,
        customX: Math.max(0, newX),
        customWidth: col.customWidth ?? col.width ?? undefined,
      };
    }),
    config,
  );
}

export function resizeColumnHeaderW(columns: Column[], colId: string, newW: number): Column[] {
  return columns.map(col =>
    col.id === colId ? { ...col, headerCustomWidth: Math.max(47, newW) } : col,
  );
}

export function resizeColumnHeaderH(columns: Column[], colId: string, newH: number): Column[] {
  return columns.map(col =>
    col.id === colId ? { ...col, headerCustomHeight: Math.max(16, newH) } : col,
  );
}

export function resizeDesignerColumnW(
  columns: Column[],
  colId: string,
  newW: number,
  config: CalculatorConfig,
): Column[] {
  return recalculate(
    columns.map(col => col.id === colId
      ? { ...col, widthMode: 'custom' as const, customWidth: Math.max(DW_MIN_COLUMN_WIDTH, newW) }
      : col),
    config,
  );
}

export function resizeColumnH(columns: Column[], colId: string, newH: number): Column[] {
  return columns.map(col =>
    col.id === colId ? { ...col, customHeight: Math.max(16, newH) } : col,
  );
}

export function setColumnXY(
  columns: Column[],
  colId: string,
  newX: number,
  newY: number,
  config: CalculatorConfig,
): Column[] {
  return recalculate(
    columns.map(col => {
      if (col.id !== colId) return col;
      return {
        ...col,
        widthMode: 'custom' as const,
        customX: Math.max(0, newX),
        customY: Math.max(0, newY),
        customWidth: col.customWidth ?? col.width ?? undefined,
      };
    }),
    config,
  );
}

export function setColumnHeight(columns: Column[], colId: string, newH: number): Column[] {
  return columns.map(col =>
    col.id === colId ? { ...col, customHeight: Math.max(16, newH) } : col,
  );
}

export function setColumnHeaderGeometry(
  columns: Column[],
  colId: string,
  changes: {
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
  },
): Column[] {
  return columns.map(col => col.id === colId ? { ...col, ...changes } : col);
}

export function setColumnDetailRow(columns: Column[], colId: string, rowId: string | undefined): Column[] {
  return columns.map(col => col.id === colId ? { ...col, detailRowId: rowId } : col);
}

export function setColumnHeaderRow(columns: Column[], colId: string, rowId: string | undefined): Column[] {
  return columns.map(col => col.id === colId ? { ...col, headerRowId: rowId } : col);
}
