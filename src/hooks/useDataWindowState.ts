import { useState, useEffect, useMemo, useRef } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, PBAlignment, CalculatorConfig } from '../types';
import { recalculate } from '../lib/calculator';
import { generate } from '../lib/generator';
import { saveState, loadState, clearState } from '../lib/persistence';
import { resolveColBindings, resolveTextBindings } from '../lib/row-bindings';
import * as ColOps from '../domain/operations/column-ops';
import * as GrpOps from '../domain/operations/group-ops';
import * as TxtOps from '../domain/operations/text-ops';
import * as RowOps from '../domain/operations/row-ops';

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

  const isFirstConfigRender = useRef(true);
  useEffect(() => {
    if (isFirstConfigRender.current) { isFirstConfigRender.current = false; return; }
    setColumns(prev => recalculate(prev, config));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  useEffect(() => {
    if (!loaded) return;
    saveState(columns, groups, texts, rows);
  }, [columns, groups, texts, rows, loaded]);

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
    setColumns(prev => ColOps.changeColumn(prev, index, field, value, config));
  }

  function handleColumnPaste(startIndex: number, field: 'header' | 'maxChars' | 'mockValue', lines: string[]) {
    setColumns(prev => ColOps.pasteColumn(prev, startIndex, field, lines, config));
  }

  function handleAddColumn(atIndex: number) {
    setColumns(prev => ColOps.addColumn(prev, atIndex, config));
  }

  function handleAddColumnNoHeader(atIndex: number) {
    setColumns(prev => ColOps.addColumnNoHeader(prev, atIndex, config));
  }

  function handleRemoveColumn(index: number) {
    const { columns: newCols, groups: newGrps } = ColOps.removeColumn(columns, groups, index, config);
    setColumns(newCols);
    setGroups(newGrps);
  }

  function handleDuplicateColumn(index: number) {
    setColumns(prev => ColOps.duplicateColumn(prev, index, config));
  }

  function handleColumnAlignmentChange(index: number, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnAlignmentByIndex(prev, index, field, value));
  }

  function handleColumnAlignmentChangeById(colId: string, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnAlignmentById(prev, colId, field, value));
  }

  function handleColumnClearAlignment(colId: string, field: 'textAlignment' | 'columnAlignment') {
    pushSnapshot();
    setColumns(prev => ColOps.clearColumnAlignment(prev, colId, field));
  }

  function handleColumnChangeById(id: string, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) {
    setColumns(prev => ColOps.changeColumnById(prev, id, field, value, config));
  }

  function handleColumnSetWidth(colId: string, newWidthPBU: number) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnWidth(prev, colId, newWidthPBU, config));
  }

  function handleReorder(newColumns: Column[]) {
    setColumns(ColOps.reorderColumns(newColumns, config));
  }

  function handleColumnAddHeader(colId: string) {
    pushSnapshot();
    setColumns(prev => ColOps.addColumnHeader(prev, colId));
  }

  function handleColumnRemoveHeader(colId: string) {
    pushSnapshot();
    setColumns(prev => ColOps.removeColumnHeader(prev, colId));
  }

  function handleColumnDelete(colId: string) {
    pushSnapshot();
    const { columns: newCols, groups: newGrps } = ColOps.deleteColumn(columns, groups, colId, config);
    setColumns(newCols);
    setGroups(newGrps);
  }

  // --- Geometria de Coluna (Preview + Designer) ---

  function handleColumnResizeStart() {
    pushSnapshot();
  }

  function handleColumnWidthChange(colId: string, newWidthPBU: number) {
    setColumns(prev => ColOps.changeColumnWidth(prev, colId, newWidthPBU, config));
  }

  function handleRecalculateX() {
    pushSnapshot();
    setColumns(prev => ColOps.recalculateColumnX(prev, config));
  }

  function handleColumnResetToAuto(colId: string) {
    pushSnapshot();
    setColumns(prev => ColOps.resetColumnToAuto(prev, colId, config));
  }

  function handleObjectMoveStart() {
    setUndoStack(prev => [...prev, { columns, groups, texts, rows }]);
    setRedoStack([]);
    setColumns(prev => ColOps.lockAutoColumns(prev));
  }

  function handleColumnMove(colId: string, newX: number, newY: number) {
    setColumns(prev => ColOps.moveColumn(prev, colId, newX, newY, config));
  }

  function handleColumnHeaderMove(colId: string, newX: number, newY: number) {
    setColumns(prev => ColOps.moveColumnHeader(prev, colId, newX, newY, config));
  }

  function handleColumnHeaderResizeW(colId: string, newW: number) {
    setColumns(prev => ColOps.resizeColumnHeaderW(prev, colId, newW));
  }

  function handleColumnHeaderResizeH(colId: string, newH: number) {
    setColumns(prev => ColOps.resizeColumnHeaderH(prev, colId, newH));
  }

  function handleDesignerColumnResizeW(colId: string, newW: number) {
    setColumns(prev => ColOps.resizeDesignerColumnW(prev, colId, newW, config));
  }

  function handleColumnResizeH(colId: string, newH: number) {
    setColumns(prev => ColOps.resizeColumnH(prev, colId, newH));
  }

  function handleColumnSetXY(colId: string, newX: number, newY: number) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnXY(prev, colId, newX, newY, config));
  }

  function handleColumnSetHeight(colId: string, newH: number) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnHeight(prev, colId, newH));
  }

  function handleColumnSetHeaderGeometry(colId: string, changes: {
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
  }) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnHeaderGeometry(prev, colId, changes));
  }

  // --- Operações de Grupo ---

  function handleGroupCreate(title: string, columnIds: string[], alignment: PBAlignment) {
    pushSnapshot();
    setGroups(prev => GrpOps.createGroup(prev, title, columnIds, alignment));
  }

  function handleGroupUpdate(id: string, changes: Partial<Pick<ColumnGroup, 'title' | 'columnIds' | 'alignment'>>) {
    pushSnapshot();
    setGroups(prev => GrpOps.updateGroup(prev, id, changes));
  }

  function handleGroupDelete(id: string) {
    pushSnapshot();
    setGroups(prev => GrpOps.deleteGroup(prev, id));
  }

  function handleGroupMove(groupId: string, newX: number, newY: number) {
    setGroups(prev => GrpOps.moveGroup(prev, groupId, newX, newY));
  }

  function handleGroupResizeW(groupId: string, newW: number) {
    setGroups(prev => GrpOps.resizeGroupW(prev, groupId, newW));
  }

  function handleGroupResizeH(groupId: string, newH: number) {
    setGroups(prev => GrpOps.resizeGroupH(prev, groupId, newH));
  }

  function handleGroupSetGeometry(groupId: string, changes: { customX?: number; customY?: number; customWidth?: number; customHeight?: number }) {
    pushSnapshot();
    setGroups(prev => GrpOps.setGroupGeometry(prev, groupId, changes));
  }

  // --- Operações de DWText ---

  function handleAddText(band: 'header' | 'detail') {
    pushSnapshot();
    setTexts(prev => TxtOps.addText(prev, groups, columns, band));
  }

  function handleTextMove(textId: string, newX: number, newY: number) {
    setTexts(prev => TxtOps.moveText(prev, textId, newX, newY));
  }

  function handleTextResizeW(textId: string, newW: number) {
    setTexts(prev => TxtOps.resizeTextW(prev, textId, newW));
  }

  function handleTextResizeH(textId: string, newH: number) {
    setTexts(prev => TxtOps.resizeTextH(prev, textId, newH));
  }

  function handleTextSetGeometry(textId: string, changes: Partial<Pick<DWText, 'x' | 'y' | 'width' | 'height'>>) {
    pushSnapshot();
    setTexts(prev => TxtOps.setTextGeometry(prev, textId, changes));
  }

  function handleTextDelete(textId: string) {
    pushSnapshot();
    setTexts(prev => TxtOps.deleteText(prev, textId));
  }

  function handleTextChange(textId: string, field: 'text' | 'name', value: string) {
    setTexts(prev => TxtOps.changeText(prev, textId, field, value));
  }

  function handleTextAlignmentChange(textId: string, value: PBAlignment) {
    pushSnapshot();
    setTexts(prev => TxtOps.setTextAlignment(prev, textId, value));
  }

  // --- Operações de DesignerRow ---

  function handleAddRow(band: 'header' | 'detail') {
    pushSnapshot();
    setRows(prev => RowOps.addRow(prev, band));
  }

  function handleRowMove(rowId: string, newY: number) {
    setRows(prev => RowOps.moveRow(prev, rowId, newY));
  }

  function handleRowResizeH(rowId: string, newH: number) {
    setRows(prev => RowOps.resizeRowH(prev, rowId, newH));
  }

  function handleRowUpdate(rowId: string, changes: { y?: number; height?: number }) {
    pushSnapshot();
    setRows(prev => RowOps.updateRow(prev, rowId, changes));
  }

  function handleRowDelete(rowId: string) {
    pushSnapshot();
    const result = RowOps.deleteRow(rows, columns, texts, rowId);
    setRows(result.rows);
    setColumns(result.columns);
    setTexts(result.texts);
  }

  function handleColumnSetDetailRow(colId: string, rowId: string | undefined) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnDetailRow(prev, colId, rowId));
  }

  function handleColumnSetHeaderRow(colId: string, rowId: string | undefined) {
    pushSnapshot();
    setColumns(prev => ColOps.setColumnHeaderRow(prev, colId, rowId));
  }

  function handleTextSetRow(textId: string, rowId: string | undefined) {
    pushSnapshot();
    setTexts(prev => TxtOps.setTextRow(prev, textId, rowId));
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
    handleColumnClearAlignment,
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
