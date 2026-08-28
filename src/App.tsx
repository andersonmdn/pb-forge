import { useState, useEffect, useMemo, useRef } from 'react';
import type { Column, PBAlignment, CalculatorConfig } from './types';
import { recalculate, recalculateXPositions } from './lib/calculator';
import { generate } from './lib/generator';
import { saveState, loadState, clearState } from './lib/persistence';
import { saveConfig, loadConfig } from './lib/config';
import Toolbar from './components/Toolbar';
import StepOne from './components/StepOne';
import StepTwo from './components/StepTwo';
import StepThree from './components/StepThree';
import Preview from './components/Preview';
import SettingsModal from './components/SettingsModal';
import VersionBadge from './components/VersionBadge';
import { PatternAnalyzer } from './components/PatternAnalyzer';
import './index.css';

type ActiveView = 'forge' | 'analyzer';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('forge');
  const [columns, setColumns] = useState<Column[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [config, setConfig] = useState<CalculatorConfig>(() => loadConfig());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [undoStack, setUndoStack] = useState<Column[][]>([]);
  const [redoStack, setRedoStack] = useState<Column[][]>([]);

  // Carrega estado salvo na primeira renderização, recalculando com config do usuário
  useEffect(() => {
    const saved = loadState();
    if (saved && saved.length > 0) setColumns(recalculate(saved, config));
    setLoaded(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-salva sempre que columns muda (após o carregamento inicial)
  useEffect(() => {
    if (!loaded) return;
    saveState(columns);
  }, [columns, loaded]);

  // Auto-salva config sempre que muda
  useEffect(() => {
    saveConfig(config);
  }, [config]);

  // Gera o markup em tempo real; retorna '' se colunas incompletas
  const result = useMemo(() => {
    if (columns.length === 0) return '';
    try { return generate(columns); }
    catch { return ''; }
  }, [columns]);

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
    setColumns(recalculate(columns.filter((_, i) => i !== index), config));
  }

  function handleDuplicateColumn(index: number) {
    const src = columns[index];
    const copy: Column = { ...src, id: crypto.randomUUID(), name: `${src.name}_copia` };
    const updated = [...columns.slice(0, index + 1), copy, ...columns.slice(index + 1)];
    setColumns(recalculate(updated, config));
  }

  function handleColumnAlignmentChange(index: number, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) {
    setUndoStack(prev => [...prev, columns]);
    setRedoStack([]);
    setColumns(columns.map((col, i) => (i === index ? { ...col, [field]: value } : col)));
  }

  function handleColumnAlignmentChangeById(colId: string, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) {
    setUndoStack(prev => [...prev, columns]);
    setRedoStack([]);
    setColumns(prev => prev.map(col => col.id === colId ? { ...col, [field]: value } : col));
  }

  function handleReorder(newColumns: Column[]) {
    setColumns(recalculate(newColumns, config));
  }

  function handleNewProject() {
    if (columns.length > 0 && !window.confirm('Descartar o projeto atual e começar do zero?')) return;
    clearState();
    setColumns([]);
  }

  function handleImport(imported: Column[]) {
    setColumns(imported);
  }

  function handleColumnResizeStart() {
    setUndoStack(prev => [...prev, columns]);
    setRedoStack([]);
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
    setUndoStack(prev => [...prev, columns]);
    setRedoStack([]);
    setColumns(recalculate(recalculateXPositions(columns), config));
  }

  function handleColumnResetToAuto(colId: string) {
    setUndoStack(prev => [...prev, columns]);
    setRedoStack([]);
    setColumns(prev => {
      const updated = prev.map(col =>
        col.id === colId
          ? { ...col, widthMode: 'auto' as const, customWidth: undefined }
          : col
      );
      return recalculate(updated, config);
    });
  }

  function handleUndo() {
    if (undoStack.length === 0) return;
    setRedoStack(prev => [columns, ...prev]);
    setColumns(undoStack[undoStack.length - 1]);
    setUndoStack(prev => prev.slice(0, -1));
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    setUndoStack(prev => [...prev, columns]);
    setColumns(redoStack[0]);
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

  function handleStepOneParsed(parsed: Column[]) {
    if (
      columns.length > 0 &&
      !window.confirm('Substituir as colunas atuais pelas colunas coladas?')
    ) return;
    handleParsed(parsed);
  }

  return (
    <div className="container">
      <h1>PB Forge</h1>
      <p className="subtitle">
        Gera automaticamente <code>text(band=header)</code> e{' '}
        <code>column(band=detail)</code> a partir de uma lista de colunas.
      </p>

      <Toolbar
        columns={columns}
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

      {activeView === 'analyzer' ? (
        <PatternAnalyzer />
      ) : (
        <>
          <StepOne onParsed={handleStepOneParsed} />

          {columns.length > 0 && (
            <>
              <StepTwo
                columns={columns}
                onColumnChange={handleColumnChange}
                onColumnPaste={handleColumnPaste}
                onAddColumn={handleAddColumn}
                onRemoveColumn={handleRemoveColumn}
                onReorder={handleReorder}
                onDuplicateColumn={handleDuplicateColumn}
                onColumnAlignmentChange={handleColumnAlignmentChange}
                onColumnResetToAuto={(index) => handleColumnResetToAuto(columns[index].id)}
                onRecalculateX={handleRecalculateX}
              />
              <Preview
                columns={columns}
                onColumnResizeStart={handleColumnResizeStart}
                onColumnWidthChange={handleColumnWidthChange}
                onColumnResetToAuto={handleColumnResetToAuto}
                onColumnAlignmentChange={handleColumnAlignmentChangeById}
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
