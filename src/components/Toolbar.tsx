import { useRef } from 'react';
import type { Column, ColumnGroup } from '../types';
import { exportProject } from '../lib/exporter';
import { readProjectFile } from '../lib/importer';

type ActiveView = 'forge' | 'analyzer';

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  onNew: () => void;
  onImport: (result: { columns: Column[]; groups: ColumnGroup[] }) => void;
  onOpenSettings: () => void;
}

export default function Toolbar({ columns, groups, activeView, onViewChange, onNew, onImport, onOpenSettings }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleImportClick() {
    if (
      columns.length > 0 &&
      !window.confirm('Substituir o projeto atual pelo arquivo importado?')
    ) {
      return;
    }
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
      alert((err as Error).message);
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
            onClick={() => exportProject(columns, groups)}
            disabled={columns.length === 0}
          >
            Exportar
          </button>
          <button
            className="btn btn-secondary toolbar-settings"
            onClick={onOpenSettings}
            title="Configurações de cálculo"
            aria-label="Configurações de cálculo"
          >
            ⚙
          </button>
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </div>
  );
}
