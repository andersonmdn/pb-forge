import { useState, useEffect } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, CalculatorConfig } from './types';
import { loadConfig, saveConfig } from './lib/config';
import { useDataWindowState } from './hooks/useDataWindowState';
import Toolbar from './components/Toolbar';
import StepOne, { StepOneChip } from './components/forge/StepOne';
import StepTwo from './components/forge/StepTwo';
import StepThree from './components/forge/StepThree';
import Preview from './components/Preview';
import Designer from './components/designer/Designer';
import SettingsModal from './components/SettingsModal';
import ConfirmDialog from './components/ConfirmDialog';
import VersionBadge from './components/VersionBadge';
import { PatternAnalyzer } from './components/analyzer/PatternAnalyzer';
import './styles/index.css';

type ActiveView = 'forge' | 'analyzer' | 'designer';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('forge');
  const [config, setConfig] = useState<CalculatorConfig>(() => loadConfig());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [importLabel, setImportLabel] = useState('');

  const dw = useDataWindowState(config);

  useEffect(() => {
    saveConfig(config);
  }, [config]);

  function handleSaveConfig(newConfig: CalculatorConfig) {
    setConfig(newConfig);
  }

  function handleNewProject() {
    if (dw.hasContent) { setConfirmNew(true); return; }
    dw.clearProject();
  }

  function handleConfirmNew() {
    setConfirmNew(false);
    dw.clearProject();
  }

  function handleStepOneParsed(parsed: Column[], label: string) {
    setImportLabel(label);
    dw.parsedFromStepOne(parsed);
  }

  function handleImport(data: { columns: Column[]; groups: ColumnGroup[]; texts?: DWText[]; rows?: DesignerRow[] }) {
    dw.importData(data);
  }

  return (
    <div className={`container${activeView === 'designer' ? ' container--designer' : ''}`}>
      <h1>PB Forge</h1>
      <p className="subtitle">
        Cole os nomes das colunas e receba o código DataWindow gerado automaticamente — pronto para colar no PowerBuilder.
      </p>

      <Toolbar
        columns={dw.columns}
        groups={dw.groups}
        texts={dw.texts}
        rows={dw.rows}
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
      ) : activeView === 'designer' ? (
        <Designer
          columns={dw.columns}
          groups={dw.groups}
          texts={dw.texts}
          rows={dw.rows}
          result={dw.result}
          canUndo={dw.canUndo}
          canRedo={dw.canRedo}
          onNew={handleNewProject}
          onImport={handleImport}
          onColumnChangeById={dw.handleColumnChangeById}
          onColumnAlignmentChange={dw.handleColumnAlignmentChangeById}
          onColumnClearAlignment={dw.handleColumnClearAlignment}
          onColumnResetToAuto={dw.handleColumnResetToAuto}
          onColumnSetWidth={dw.handleColumnSetWidth}
          onReorder={dw.handleReorder}
          onAddColumn={dw.handleAddColumn}
          onAddColumnNoHeader={dw.handleAddColumnNoHeader}
          onColumnAddHeader={dw.handleColumnAddHeader}
          onColumnRemoveHeader={dw.handleColumnRemoveHeader}
          onRecalculateX={dw.handleRecalculateX}
          onGroupUpdate={dw.handleGroupUpdate}
          onGroupDelete={dw.handleGroupDelete}
          onUndo={dw.handleUndo}
          onRedo={dw.handleRedo}
          onObjectMoveStart={dw.handleObjectMoveStart}
          onColumnMove={dw.handleColumnMove}
          onColumnHeaderMove={dw.handleColumnHeaderMove}
          onGroupMove={dw.handleGroupMove}
          onResizeStart={dw.handleColumnResizeStart}
          onColumnResizeW={dw.handleDesignerColumnResizeW}
          onColumnResizeH={dw.handleColumnResizeH}
          onColumnHeaderResizeW={dw.handleColumnHeaderResizeW}
          onColumnHeaderResizeH={dw.handleColumnHeaderResizeH}
          onGroupResizeW={dw.handleGroupResizeW}
          onGroupResizeH={dw.handleGroupResizeH}
          onColumnSetXY={dw.handleColumnSetXY}
          onColumnSetHeight={dw.handleColumnSetHeight}
          onColumnSetHeaderGeometry={dw.handleColumnSetHeaderGeometry}
          onGroupSetGeometry={dw.handleGroupSetGeometry}
          onAddText={dw.handleAddText}
          onTextMove={dw.handleTextMove}
          onTextResizeW={dw.handleTextResizeW}
          onTextResizeH={dw.handleTextResizeH}
          onTextSetGeometry={dw.handleTextSetGeometry}
          onTextDelete={dw.handleTextDelete}
          onTextChange={dw.handleTextChange}
          onTextAlignmentChange={dw.handleTextAlignmentChange}
          onAddRow={dw.handleAddRow}
          onColumnDelete={dw.handleColumnDelete}
          onRowMove={dw.handleRowMove}
          onRowResizeH={dw.handleRowResizeH}
          onRowUpdate={dw.handleRowUpdate}
          onRowDelete={dw.handleRowDelete}
          onColumnSetDetailRow={dw.handleColumnSetDetailRow}
          onColumnSetHeaderRow={dw.handleColumnSetHeaderRow}
          onTextSetRow={dw.handleTextSetRow}
        />
      ) : (
        <>
          {dw.columns.length > 0 ? (
            <StepOneChip count={dw.columns.length} label={importLabel} onReset={dw.handleResetToStepOne} />
          ) : (
            <StepOne onParsed={handleStepOneParsed} />
          )}

          {dw.columns.length > 0 && (
            <>
              <StepTwo
                columns={dw.columns}
                groups={dw.groups}
                onColumnChange={dw.handleColumnChange}
                onColumnPaste={dw.handleColumnPaste}
                onAddColumn={dw.handleAddColumn}
                onRemoveColumn={dw.handleRemoveColumn}
                onReorder={dw.handleReorder}
                onDuplicateColumn={dw.handleDuplicateColumn}
                onColumnAlignmentChange={dw.handleColumnAlignmentChange}
                onColumnResetToAuto={(index) => dw.handleColumnResetToAuto(dw.columns[index].id)}
                onRecalculateX={dw.handleRecalculateX}
                onGroupCreate={dw.handleGroupCreate}
                onGroupUpdate={dw.handleGroupUpdate}
                onGroupDelete={dw.handleGroupDelete}
              />
              <Preview
                columns={dw.columns}
                groups={dw.groups}
                onColumnResizeStart={dw.handleColumnResizeStart}
                onColumnWidthChange={dw.handleColumnWidthChange}
                onColumnResetToAuto={dw.handleColumnResetToAuto}
                onColumnAlignmentChange={dw.handleColumnAlignmentChangeById}
                onGroupUpdate={dw.handleGroupUpdate}
                onGroupDelete={dw.handleGroupDelete}
              />
              <StepThree result={dw.result} />
            </>
          )}
        </>
      )}
      <VersionBadge />
    </div>
  );
}
