import { useState, useEffect, useMemo, useRef } from 'react';
import type { Column, ColumnGroup, PBAlignment, CalculatorConfig } from './types';
import { recalculate, recalculateXPositions } from './lib/calculator';
import { generate } from './lib/generator';
import { saveState, loadState, clearState } from './lib/persistence';
import { saveConfig, loadConfig } from './lib/config';
import Toolbar from './components/Toolbar';
import StepOne, { StepOneChip } from './components/StepOne';
import StepTwo from './components/StepTwo';
import StepThree from './components/StepThree';
import Preview from './components/Preview';
import SettingsModal from './components/SettingsModal';
import ConfirmDialog from './components/ConfirmDialog';
import VersionBadge from './components/VersionBadge';
import { PatternAnalyzer } from './components/PatternAnalyzer';
import './styles/index.css';

type ActiveView = 'forge' | 'analyzer';

interface AppSnapshot {
  columns: Column[];
  groups: ColumnGroup[];
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('forge');
  const [columns, setColumns] = useState<Column[]>([]);
  const [groups, setGroups] = useState<ColumnGroup[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [config, setConfig] = useState<CalculatorConfig>(() => loadConfig());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [importLabel, setImportLabel] = useState('');
  const [undoStack, setUndoStack] = useState<AppSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<AppSnapshot[]>([]);

  // Carrega estado salvo na primeira renderização, recalculando com config do usuário
  useEffect(() => {
    const saved = loadState();
    if (saved) {
      if (saved.columns.length > 0) setColumns(recalculate(saved.columns, config));
      setGroups(saved.groups);
    }
    setLoaded(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-salva sempre que columns ou groups mudam (após o carregamento inicial)
  useEffect(() => {
    if (!loaded) return;
    saveState(columns, groups);
  }, [columns, groups, loaded]);

  // Auto-salva config sempre que muda
  useEffect(() => {
    saveConfig(config);
  }, [config]);

  // Gera o markup em tempo real; retorna '' se colunas incompletas
  const result = useMemo(() => {
    if (columns.length === 0) return '';
    try { return generate(columns, groups); }
    catch { return ''; }
  }, [columns, groups]);

  // Empurra snapshot para o undo stack antes de qualquer operação reversível
  function pushSnapshot() {
    setUndoStack(prev => [...prev, { columns, groups }]);
    setRedoStack([]);
  }

  function handleParsed(parsed: Column[]) {
    setColumns(recalculate(parsed, config));
  }

  function handleSaveConfig(newConfig: CalculatorConfig) {
    setConfig(newConfig);
    setColumns(prev => recalculate(prev, newConfig));
  }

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
    const newCol: Column = {
      id: crypto.randomUUID(),
      name,
      header: '',
      maxChars: '',
      width: null,
      x: null,
    };
    const updated = [...columns.slice(0, atIndex), newCol, ...columns.slice(atIndex)];
    setColumns(recalculate(updated, config));
  }

  function handleRemoveColumn(index: number) {
    const removedId = columns[index].id;
    // Remove silenciosamente da associação de grupos
    setGroups(prev =>
      prev
        .map(g => ({ ...g, columnIds: g.columnIds.filter(id => id !== removedId) }))
        .filter(g => g.columnIds.length > 0)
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

  function handleReorder(newColumns: Column[]) {
    setColumns(recalculate(newColumns, config));
  }

  function handleNewProject() {
    if (columns.length > 0) { setConfirmNew(true); return; }
    clearState();
    setColumns([]);
    setGroups([]);
  }

  function handleConfirmNew() {
    setConfirmNew(false);
    clearState();
    setColumns([]);
    setGroups([]);
  }

  function handleImport({ columns: importedCols, groups: importedGroups }: { columns: Column[]; groups: ColumnGroup[] }) {
    setColumns(importedCols);
    setGroups(importedGroups);
  }

  function handleColumnResizeStart() {
    pushSnapshot();
  }

  function handleColumnWidthChange(colId: string, newWidthPBU: number) {
    setColumns(prev => {
      const resizedIndex = prev.findIndex(col => col.id === colId);
      const updated = prev.map((col, idx) => {
        if (col.id === colId) {
          return { ...col, widthMode: 'custom' as const, customWidth: newWidthPBU };
        }
        if (idx > resizedIndex) {
          return { ...col, customX: undefined };
        }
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
        col.id === colId
          ? { ...col, widthMode: 'auto' as const, customWidth: undefined }
          : col
      );
      return recalculate(updated, config);
    });
  }

  // --- Handlers de Grupo ---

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

  // --- Undo / Redo ---

  function handleUndo() {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setRedoStack(prev => [{ columns, groups }, ...prev]);
    setColumns(last.columns);
    setGroups(last.groups);
    setUndoStack(prev => prev.slice(0, -1));
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    const first = redoStack[0];
    setUndoStack(prev => [...prev, { columns, groups }]);
    setColumns(first.columns);
    setGroups(first.groups);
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

  function handleStepOneParsed(parsed: Column[], label: string) {
    setImportLabel(label);
    setGroups([]);
    handleParsed(parsed);
  }

  function handleResetToStepOne() {
    setColumns([]);
    setGroups([]);
    setImportLabel('');
  }

  return (
    <div className="container">
      <h1>PB Forge</h1>
      <p className="subtitle">
        Cole os nomes das colunas e receba o código DataWindow gerado automaticamente — pronto para colar no PowerBuilder.
      </p>

      <Toolbar
        columns={columns}
        groups={groups}
        activeView={activeView}
        onViewChange={setActiveView}
        onNew={handleNewProject}
        onImport={handleImport}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <SettingsModal
        key={settingsOpen ? 'open' : 'closed'}
        open={settingsOpen}
        config={config}
        onSave={handleSaveConfig}
        onClose={() => setSettingsOpen(false)}
      />
      <ConfirmDialog
        open={confirmNew}
        title="Novo projeto"
        message="Descartar o projeto atual e começar do zero?"
        confirmLabel="Descartar"
        cancelLabel="Cancelar"
        onConfirm={handleConfirmNew}
        onCancel={() => setConfirmNew(false)}
      />

      {activeView === 'analyzer' ? (
        <PatternAnalyzer />
      ) : (
        <>
          {columns.length > 0 ? (
            <StepOneChip count={columns.length} label={importLabel} onReset={handleResetToStepOne} />
          ) : (
            <StepOne onParsed={handleStepOneParsed} />
          )}

          {columns.length > 0 && (
            <>
              <StepTwo
                columns={columns}
                groups={groups}
                onColumnChange={handleColumnChange}
                onColumnPaste={handleColumnPaste}
                onAddColumn={handleAddColumn}
                onRemoveColumn={handleRemoveColumn}
                onReorder={handleReorder}
                onDuplicateColumn={handleDuplicateColumn}
                onColumnAlignmentChange={handleColumnAlignmentChange}
                onColumnResetToAuto={(index) => handleColumnResetToAuto(columns[index].id)}
                onRecalculateX={handleRecalculateX}
                onGroupCreate={handleGroupCreate}
                onGroupUpdate={handleGroupUpdate}
                onGroupDelete={handleGroupDelete}
              />
              <Preview
                columns={columns}
                groups={groups}
                onColumnResizeStart={handleColumnResizeStart}
                onColumnWidthChange={handleColumnWidthChange}
                onColumnResetToAuto={handleColumnResetToAuto}
                onColumnAlignmentChange={handleColumnAlignmentChangeById}
                onGroupUpdate={handleGroupUpdate}
                onGroupDelete={handleGroupDelete}
              />
              <StepThree result={result} />
            </>
          )}
        </>
      )}
      <VersionBadge />
    </div>
  );
}
