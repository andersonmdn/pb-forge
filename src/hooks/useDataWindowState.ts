import { useState, useEffect, useMemo, useRef } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, PBAlignment, CalculatorConfig } from '../types';
import { recalculate, recalculateXPositions } from '../lib/calculator';
import { DW_MIN_COLUMN_WIDTH, DW_OBJ_Y, DW_OBJ_HEIGHT, DW_HEADER_Y_WITH_GROUP } from '../lib/dw-coords';
import { generate } from '../lib/generator';
import { saveState, loadState, clearState } from '../lib/persistence';
import { resolveColBindings, resolveTextBindings } from '../lib/row-bindings';

interface AppSnapshot {
  columns: Column[];
  groups: ColumnGroup[];
  texts: DWText[];
  rows: DesignerRow[];
}

export function useDataWindowState(config: CalculatorConfig) {
  const [columns, setColumns] = useState<Column[]>([]);
  const [groups, setGroups] = useState<ColumnGroup[]>([]);
  const [texts, setTexts] = useState<DWText[]>([]);
  const [rows, setRows] = useState<DesignerRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [undoStack, setUndoStack] = useState<AppSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<AppSnapshot[]>([]);

  // Carrega estado salvo na primeira renderização
  useEffect(() => {
    const saved = loadState();
    if (saved) {
      if (saved.columns.length > 0) setColumns(recalculate(saved.columns, config));
      setGroups(saved.groups);
      setTexts(saved.texts);
      setRows(saved.rows);
    }
    setLoaded(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recalcula colunas quando config muda (pula o primeiro render)
  const isFirstConfigRender = useRef(true);
  useEffect(() => {
    if (isFirstConfigRender.current) { isFirstConfigRender.current = false; return; }
    setColumns(prev => recalculate(prev, config));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  // Auto-salva quando o estado do domínio muda (após carga inicial)
  useEffect(() => {
    if (!loaded) return;
    saveState(columns, groups, texts, rows);
  }, [columns, groups, texts, rows, loaded]);

  // Markup gerado em tempo real
  const result = useMemo(() => {
    if (columns.length === 0 && texts.length === 0) return '';
    try { return generate(resolveColBindings(columns, rows), groups, resolveTextBindings(texts, rows)); }
    catch { return ''; }
  }, [columns, groups, texts, rows]);

  function pushSnapshot() {
    setUndoStack(prev => [...prev, { columns, groups, texts, rows }]);
    setRedoStack([]);
  }

  // --- Projeto ---

  function clearProject() {
    clearState();
    setColumns([]);
    setGroups([]);
    setTexts([]);
    setRows([]);
  }

  function importData(data: { columns: Column[]; groups: ColumnGroup[]; texts?: DWText[]; rows?: DesignerRow[] }) {
    setColumns(data.columns);
    setGroups(data.groups);
    setTexts(data.texts ?? []);
    setRows(data.rows ?? []);
  }

  // Chamado quando StepOne termina o parse; reseta grupos pois é um novo DataWindow
  function parsedFromStepOne(parsed: Column[]) {
    setGroups([]);
    setColumns(recalculate(parsed, config));
  }

  function handleResetToStepOne() {
    setColumns([]);
    setGroups([]);
  }

  // --- Undo / Redo ---

  function handleUndo() {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setRedoStack(prev => [{ columns, groups, texts, rows }, ...prev]);
    setColumns(last.columns);
    setGroups(last.groups);
    setTexts(last.texts);
    setRows(last.rows);
    setUndoStack(prev => prev.slice(0, -1));
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    const first = redoStack[0];
    setUndoStack(prev => [...prev, { columns, groups, texts, rows }]);
    setColumns(first.columns);
    setGroups(first.groups);
    setTexts(first.texts);
    setRows(first.rows);
    setRedoStack(prev => prev.slice(1));
  }

  const handleUndoRef = useRef(handleUndo);
  handleUndoRef.current = handleUndo;
  const handleRedoRef = useRef(handleRedo);
  handleRedoRef.current = handleRedo;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) { e.preventDefault(); handleUndoRef.current(); }
      if (e.ctrlKey && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); handleRedoRef.current(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // --- Operações de Coluna ---

  function handleColumnChange(index: number, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) {
    const updated = columns.map((col, i) => (i === index ? { ...col, [field]: value } : col));
    const needsRecalc = field === 'header' || field === 'maxChars';
    setColumns(needsRecalc ? recalculate(updated, config) : updated);
  }

  function handleColumnPaste(startIndex: number, field: 'header' | 'maxChars' | 'mockValue', lines: string[]) {
    const updated = columns.map((col, i) => {
      const lineIndex = i - startIndex;
      if (lineIndex < 0 || lineIndex >= lines.length) return col;
      return { ...col, [field]: lines[lineIndex] };
    });
    setColumns(recalculate(updated, config));
  }

  function handleAddColumn(atIndex: number) {
    const name = `nova_coluna_${columns.length + 1}`;
    const newCol: Column = { id: crypto.randomUUID(), name, header: '', maxChars: '', width: null, x: null };
    const updated = [...columns.slice(0, atIndex), newCol, ...columns.slice(atIndex)];
    setColumns(recalculate(updated, config));
  }

  function handleAddColumnNoHeader(atIndex: number) {
    const name = `nova_coluna_${columns.length + 1}`;
    const newCol: Column = { id: crypto.randomUUID(), name, header: '', maxChars: '', width: null, x: null, hasHeader: false };
    const updated = [...columns.slice(0, atIndex), newCol, ...columns.slice(atIndex)];
    setColumns(recalculate(updated, config));
  }

  function handleRemoveColumn(index: number) {
    const removedId = columns[index].id;
    setGroups(prev =>
      prev
        .map(g => ({ ...g, columnIds: g.columnIds.filter(id => id !== removedId) }))
        .filter(g => g.columnIds.length > 0),
    );
    setColumns(recalculate(columns.filter((_, i) => i !== index), config));
  }

  function handleDuplicateColumn(index: number) {
    const src = columns[index];
    const copy: Column = { ...src, id: crypto.randomUUID(), name: `${src.name}_copia` };
    const updated = [...columns.slice(0, index + 1), copy, ...columns.slice(index + 1)];
    setColumns(recalculate(updated, config));
  }

  function handleColumnAlignmentChange(index: number, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) {
    pushSnapshot();
    setColumns(columns.map((col, i) => (i === index ? { ...col, [field]: value } : col)));
  }

  function handleColumnAlignmentChangeById(colId: string, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) {
    pushSnapshot();
    setColumns(prev => prev.map(col => col.id === colId ? { ...col, [field]: value } : col));
  }

  function handleColumnChangeById(id: string, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) {
    const updated = columns.map(col => col.id === id ? { ...col, [field]: value } : col);
    const needsRecalc = field === 'header' || field === 'maxChars';
    setColumns(needsRecalc ? recalculate(updated, config) : updated);
  }

  function handleColumnSetWidth(colId: string, newWidthPBU: number) {
    pushSnapshot();
    setColumns(prev => {
      const resizedIndex = prev.findIndex(col => col.id === colId);
      const updated = prev.map((col, idx) => {
        if (col.id === colId) return { ...col, widthMode: 'custom' as const, customWidth: newWidthPBU };
        if (idx > resizedIndex) return { ...col, customX: undefined };
        return col;
      });
      return recalculate(updated, config);
    });
  }

  function handleReorder(newColumns: Column[]) {
    setColumns(recalculate(newColumns, config));
  }

  function handleColumnAddHeader(colId: string) {
    pushSnapshot();
    setColumns(prev => prev.map(col => col.id === colId ? { ...col, hasHeader: undefined } : col));
  }

  function handleColumnRemoveHeader(colId: string) {
    pushSnapshot();
    setColumns(prev => prev.map(col => {
      if (col.id !== colId) return col;
      return {
        ...col,
        hasHeader: false,
        headerCustomX: undefined,
        headerCustomY: undefined,
        headerCustomWidth: undefined,
        headerCustomHeight: undefined,
      };
    }));
  }

  function handleColumnDelete(colId: string) {
    pushSnapshot();
    setGroups(prev =>
      prev
        .map(g => ({ ...g, columnIds: g.columnIds.filter(id => id !== colId) }))
        .filter(g => g.columnIds.length > 0),
    );
    setColumns(prev => recalculate(prev.filter(c => c.id !== colId), config));
  }

  // --- Geometria de Coluna (Preview + Designer) ---

  function handleColumnResizeStart() {
    pushSnapshot();
  }

  function handleColumnWidthChange(colId: string, newWidthPBU: number) {
    setColumns(prev => {
      const resizedIndex = prev.findIndex(col => col.id === colId);
      const updated = prev.map((col, idx) => {
        if (col.id === colId) return { ...col, widthMode: 'custom' as const, customWidth: newWidthPBU };
        if (idx > resizedIndex) return { ...col, customX: undefined };
        return col;
      });
      return recalculate(updated, config);
    });
  }

  function handleRecalculateX() {
    pushSnapshot();
    setColumns(recalculate(recalculateXPositions(columns), config));
  }

  function handleColumnResetToAuto(colId: string) {
    pushSnapshot();
    setColumns(prev => {
      const updated = prev.map(col =>
        col.id === colId ? { ...col, widthMode: 'auto' as const, customWidth: undefined } : col,
      );
      return recalculate(updated, config);
    });
  }

  // Snapshot + trava posições auto antes de qualquer drag no Designer
  function handleObjectMoveStart() {
    setUndoStack(prev => [...prev, { columns, groups, texts, rows }]);
    setRedoStack([]);
    setColumns(prev => {
      const hasAuto = prev.some(c => c.widthMode !== 'custom' && c.x !== null && c.width !== null);
      if (!hasAuto) return prev;
      return prev.map(col => {
        if (col.widthMode === 'custom') return col;
        if (col.x === null || col.width === null) return col;
        return { ...col, widthMode: 'custom' as const, customX: col.x, customWidth: col.width };
      });
    });
  }

  function handleColumnMove(colId: string, newX: number, newY: number) {
    setColumns(prev => recalculate(
      prev.map(col => {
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
    ));
  }

  function handleColumnHeaderMove(colId: string, newX: number, newY: number) {
    setColumns(prev => recalculate(
      prev.map(col => {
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
    ));
  }

  function handleColumnHeaderResizeW(colId: string, newW: number) {
    setColumns(prev => prev.map(col =>
      col.id === colId ? { ...col, headerCustomWidth: Math.max(47, newW) } : col,
    ));
  }

  function handleColumnHeaderResizeH(colId: string, newH: number) {
    setColumns(prev => prev.map(col =>
      col.id === colId ? { ...col, headerCustomHeight: Math.max(16, newH) } : col,
    ));
  }

  function handleDesignerColumnResizeW(colId: string, newW: number) {
    setColumns(prev => recalculate(
      prev.map(col => col.id === colId
        ? { ...col, widthMode: 'custom' as const, customWidth: Math.max(DW_MIN_COLUMN_WIDTH, newW) }
        : col),
      config,
    ));
  }

  function handleColumnResizeH(colId: string, newH: number) {
    setColumns(prev => prev.map(col =>
      col.id === colId ? { ...col, customHeight: Math.max(16, newH) } : col,
    ));
  }

  function handleColumnSetXY(colId: string, newX: number, newY: number) {
    pushSnapshot();
    setColumns(prev => recalculate(
      prev.map(col => {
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
    ));
  }

  function handleColumnSetHeight(colId: string, newH: number) {
    pushSnapshot();
    setColumns(prev => prev.map(col =>
      col.id === colId ? { ...col, customHeight: Math.max(16, newH) } : col,
    ));
  }

  function handleColumnSetHeaderGeometry(colId: string, changes: {
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
  }) {
    pushSnapshot();
    setColumns(prev => prev.map(col =>
      col.id === colId ? { ...col, ...changes } : col,
    ));
  }

  // --- Operações de Grupo ---

  function handleGroupCreate(title: string, columnIds: string[], alignment: PBAlignment) {
    pushSnapshot();
    const newGroup: ColumnGroup = { id: crypto.randomUUID(), title, columnIds, alignment };
    setGroups(prev => [...prev, newGroup]);
  }

  function handleGroupUpdate(id: string, changes: Partial<Pick<ColumnGroup, 'title' | 'columnIds' | 'alignment'>>) {
    pushSnapshot();
    setGroups(prev => prev.map(g => g.id === id ? { ...g, ...changes } : g));
  }

  function handleGroupDelete(id: string) {
    pushSnapshot();
    setGroups(prev => prev.filter(g => g.id !== id));
  }

  function handleGroupMove(groupId: string, newX: number, newY: number) {
    setGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, customX: Math.max(0, newX), customY: Math.max(0, newY) } : g,
    ));
  }

  function handleGroupResizeW(groupId: string, newW: number) {
    setGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, customWidth: Math.max(47, newW) } : g,
    ));
  }

  function handleGroupResizeH(groupId: string, newH: number) {
    setGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, customHeight: Math.max(16, newH) } : g,
    ));
  }

  function handleGroupSetGeometry(groupId: string, changes: { customX?: number; customY?: number; customWidth?: number; customHeight?: number }) {
    pushSnapshot();
    setGroups(prev => prev.map(g =>
      g.id === groupId ? { ...g, ...changes } : g,
    ));
  }

  // --- Operações de DWText ---

  function handleAddText(band: 'header' | 'detail') {
    pushSnapshot();
    const headerTexts = texts.filter(t => t.band === 'header');
    const detailTexts = texts.filter(t => t.band === 'detail');
    const hasGroups = groups.length > 0;

    let nextY = DW_OBJ_Y;
    if (band === 'header') {
      for (const t of headerTexts) nextY = Math.max(nextY, t.y + t.height + 8);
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
      for (const t of detailTexts) nextY = Math.max(nextY, t.y + t.height + 8);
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
    setTexts(prev => [...prev, newText]);
  }

  function handleTextMove(textId: string, newX: number, newY: number) {
    setTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, x: Math.max(0, newX), y: Math.max(0, newY) } : t,
    ));
  }

  function handleTextResizeW(textId: string, newW: number) {
    setTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, width: Math.max(47, newW) } : t,
    ));
  }

  function handleTextResizeH(textId: string, newH: number) {
    setTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, height: Math.max(16, newH) } : t,
    ));
  }

  function handleTextSetGeometry(textId: string, changes: Partial<Pick<DWText, 'x' | 'y' | 'width' | 'height'>>) {
    pushSnapshot();
    setTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, ...changes } : t,
    ));
  }

  function handleTextDelete(textId: string) {
    pushSnapshot();
    setTexts(prev => prev.filter(t => t.id !== textId));
  }

  function handleTextChange(textId: string, field: 'text' | 'name', value: string) {
    setTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, [field]: value } : t,
    ));
  }

  function handleTextAlignmentChange(textId: string, value: PBAlignment) {
    pushSnapshot();
    setTexts(prev => prev.map(t =>
      t.id === textId ? { ...t, alignment: value } : t,
    ));
  }

  // --- Operações de DesignerRow ---

  function handleAddRow(band: 'header' | 'detail') {
    pushSnapshot();
    const bandRows = rows.filter(r => r.band === band);
    let nextY = DW_OBJ_Y;
    if (bandRows.length > 0) {
      const lastRow = bandRows.reduce((max, r) => (r.y + r.height > max.y + max.height ? r : max));
      nextY = lastRow.y + lastRow.height + 8;
    }
    const newRow: DesignerRow = { id: crypto.randomUUID(), band, y: nextY, height: DW_OBJ_HEIGHT + 16 };
    setRows(prev => [...prev, newRow]);
  }

  function handleRowMove(rowId: string, newY: number) {
    setRows(prev => prev.map(r => r.id === rowId ? { ...r, y: Math.max(0, newY) } : r));
  }

  function handleRowResizeH(rowId: string, newH: number) {
    setRows(prev => prev.map(r => r.id === rowId ? { ...r, height: Math.max(16, newH) } : r));
  }

  function handleRowUpdate(rowId: string, changes: { y?: number; height?: number }) {
    pushSnapshot();
    setRows(prev => prev.map(r => r.id === rowId ? { ...r, ...changes } : r));
  }

  function handleRowDelete(rowId: string) {
    pushSnapshot();
    setRows(prev => prev.filter(r => r.id !== rowId));
    setColumns(prev => prev.map(col => {
      const c = { ...col };
      if (c.detailRowId === rowId) delete c.detailRowId;
      if (c.headerRowId === rowId) delete c.headerRowId;
      return c;
    }));
    setTexts(prev => prev.map(t => t.rowId === rowId ? { ...t, rowId: undefined } : t));
  }

  function handleColumnSetDetailRow(colId: string, rowId: string | undefined) {
    pushSnapshot();
    setColumns(prev => prev.map(col => col.id === colId ? { ...col, detailRowId: rowId } : col));
  }

  function handleColumnSetHeaderRow(colId: string, rowId: string | undefined) {
    pushSnapshot();
    setColumns(prev => prev.map(col => col.id === colId ? { ...col, headerRowId: rowId } : col));
  }

  function handleTextSetRow(textId: string, rowId: string | undefined) {
    pushSnapshot();
    setTexts(prev => prev.map(t => t.id === textId ? { ...t, rowId } : t));
  }

  return {
    // Estado
    columns,
    groups,
    texts,
    rows,
    loaded,
    result,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    hasContent: columns.length > 0 || texts.length > 0,

    // Projeto
    clearProject,
    importData,
    parsedFromStepOne,
    handleResetToStepOne,

    // Histórico
    handleUndo,
    handleRedo,

    // Coluna
    handleColumnChange,
    handleColumnPaste,
    handleAddColumn,
    handleAddColumnNoHeader,
    handleRemoveColumn,
    handleDuplicateColumn,
    handleColumnAlignmentChange,
    handleColumnAlignmentChangeById,
    handleColumnChangeById,
    handleColumnSetWidth,
    handleReorder,
    handleColumnAddHeader,
    handleColumnRemoveHeader,
    handleColumnDelete,

    // Geometria de coluna
    handleColumnResizeStart,
    handleColumnWidthChange,
    handleRecalculateX,
    handleColumnResetToAuto,
    handleObjectMoveStart,
    handleColumnMove,
    handleColumnHeaderMove,
    handleColumnHeaderResizeW,
    handleColumnHeaderResizeH,
    handleDesignerColumnResizeW,
    handleColumnResizeH,
    handleColumnSetXY,
    handleColumnSetHeight,
    handleColumnSetHeaderGeometry,

    // Grupo
    handleGroupCreate,
    handleGroupUpdate,
    handleGroupDelete,
    handleGroupMove,
    handleGroupResizeW,
    handleGroupResizeH,
    handleGroupSetGeometry,

    // DWText
    handleAddText,
    handleTextMove,
    handleTextResizeW,
    handleTextResizeH,
    handleTextSetGeometry,
    handleTextDelete,
    handleTextChange,
    handleTextAlignmentChange,

    // DesignerRow
    handleAddRow,
    handleRowMove,
    handleRowResizeH,
    handleRowUpdate,
    handleRowDelete,
    handleColumnSetDetailRow,
    handleColumnSetHeaderRow,
    handleTextSetRow,
  };
}
