import { useRef, useState } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow } from '../types';
import { exportProject } from '../lib/exporter';
import { readProjectFile } from '../lib/project-io';
import ConfirmDialog from './ConfirmDialog';

type ActiveView = 'forge' | 'analyzer' | 'designer';

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  texts: DWText[];
  rows: DesignerRow[];
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  onNew: () => void;
  onImport: (result: { columns: Column[]; groups: ColumnGroup[]; texts: DWText[]; rows: DesignerRow[] }) => void;
  onOpenSettings: () => void;
}

type DialogState =
  | { type: 'confirm-import' }
  | { type: 'alert'; message: string }
  | null;

export default function Toolbar({ columns, groups, texts, rows, activeView, onViewChange, onNew, onImport, onOpenSettings }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<DialogState>(null);

  function handleImportClick() {
    if (columns.length > 0) {
      setDialog({ type: 'confirm-import' });
      return;
    }
    fileInputRef.current?.click();
  }

  function handleConfirmImport() {
    setDialog(null);
    fileInputRef.current?.click();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const result = await readProjectFile(file);
      onImport(result);
    } catch (err) {
      setDialog({ type: 'alert', message: (err as Error).message });
    }
  }

  return (
    <div className="toolbar">
      <div className="toolbar-nav">
        <button
          className={`btn toolbar-nav-btn${activeView === 'forge' ? ' toolbar-nav-btn--active' : ''}`}
          onClick={() => onViewChange('forge')}
        >
          Gerador
        </button>
        <button
          className={`btn toolbar-nav-btn${activeView === 'analyzer' ? ' toolbar-nav-btn--active' : ''}`}
          onClick={() => onViewChange('analyzer')}
        >
          Pattern Analyzer
        </button>
        <button
          className={`btn toolbar-nav-btn${activeView === 'designer' ? ' toolbar-nav-btn--active' : ''}`}
          onClick={() => onViewChange('designer')}
        >
          Designer
        </button>
      </div>

      {activeView === 'forge' && (
        <>
          <button className="btn btn-secondary" onClick={onNew}>
            Novo projeto
          </button>
          <button className="btn btn-secondary" onClick={handleImportClick}>
            Importar
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => exportProject(columns, groups, texts, rows)}
            disabled={columns.length === 0}
          >
            Exportar
          </button>
        </>
      )}

      {(activeView === 'forge' || activeView === 'designer') && (
        <button
          className="btn btn-secondary toolbar-settings"
          onClick={onOpenSettings}
          title="Configurações de cálculo"
          aria-label="Configurações de cálculo"
        >
          ⚙
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <ConfirmDialog
        open={dialog?.type === 'confirm-import'}
        title="Importar projeto"
        message="Substituir o projeto atual pelo arquivo importado?"
        confirmLabel="Importar"
        cancelLabel="Cancelar"
        onConfirm={handleConfirmImport}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog?.type === 'alert'}
        title="Erro ao importar"
        message={dialog?.type === 'alert' ? dialog.message : ''}
        confirmLabel="Fechar"
        onConfirm={() => setDialog(null)}
        onCancel={() => setDialog(null)}
      />
    </div>
  );
}
