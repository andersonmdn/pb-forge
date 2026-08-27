import { useRef } from 'react';
import type { Column } from '../types';
import { exportProject } from '../lib/exporter';
import { readProjectFile } from '../lib/importer';

interface Props {
  columns: Column[];
  onNew: () => void;
  onImport: (columns: Column[]) => void;
  onOpenSettings: () => void;
}

export default function Toolbar({ columns, onNew, onImport, onOpenSettings }: Props) {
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
      const imported = await readProjectFile(file);
      onImport(imported);
    } catch (err) {
      alert((err as Error).message);
    }
  }

  return (
    <div className="toolbar">
      <button className="btn btn-secondary" onClick={onNew}>
        Novo projeto
      </button>
      <button className="btn btn-secondary" onClick={handleImportClick}>
        Importar
      </button>
      <button
        className="btn btn-secondary"
        onClick={() => exportProject(columns)}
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
