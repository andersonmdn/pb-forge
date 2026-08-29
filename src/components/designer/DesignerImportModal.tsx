import { useRef, useState } from 'react';
import { importFromText, importFromFile } from '../../lib/dw-column-importer';
import type { Column, ColumnGroup, DWText, DesignerRow } from '../../types';

interface Props {
  onImport: (data: { columns: Column[]; groups: ColumnGroup[]; texts: DWText[]; rows: DesignerRow[] }) => void;
  onClose: () => void;
}

type Tab = 'srd' | 'code';

export default function DesignerImportModal({ onImport, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('srd');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function switchTab(t: Tab) {
    setTab(t);
    setError('');
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError('');
    setLoading(true);
    try {
      const result = await importFromFile(file);
      if (result.columns.length === 0 && result.texts.length === 0) {
        setError('Nenhuma coluna ou texto encontrado no arquivo.');
        return;
      }
      onImport({ columns: result.columns, groups: [], texts: result.texts, rows: [] });
    } catch (err) {
      setError((err as Error).message || 'Erro ao importar arquivo.');
    } finally {
      setLoading(false);
    }
  }

  function handleCode() {
    if (!code.trim()) { setError('Cole o código DataWindow antes de importar.'); return; }
    setError('');
    try {
      const result = importFromText(code.trim());
      if (result.columns.length === 0 && result.texts.length === 0) {
        setError('Nenhuma coluna ou texto encontrado no código.');
        return;
      }
      onImport({ columns: result.columns, groups: [], texts: result.texts, rows: [] });
    } catch (err) {
      setError((err as Error).message || 'Erro ao processar código.');
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-dialog" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h2>Importar DataWindow</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body" style={{ gap: 12 }}>
          <div className="toolbar-nav" style={{ marginRight: 0, marginBottom: 4 }}>
            <button
              className={`btn toolbar-nav-btn${tab === 'srd' ? ' toolbar-nav-btn--active' : ''}`}
              onClick={() => switchTab('srd')}
            >
              Arquivo .SRD
            </button>
            <button
              className={`btn toolbar-nav-btn${tab === 'code' ? ' toolbar-nav-btn--active' : ''}`}
              onClick={() => switchTab('code')}
            >
              Colar código
            </button>
          </div>

          {tab === 'srd' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p className="hint">
                Selecione um arquivo <code>.srd</code> exportado pelo PowerBuilder.
                As colunas, posições e alinhamentos serão importados automaticamente.
              </p>
              <input
                ref={fileRef}
                type="file"
                accept=".srd,.dw"
                style={{ display: 'none' }}
                onChange={handleFile}
              />
              <button
                className="btn btn-secondary"
                onClick={() => fileRef.current?.click()}
                disabled={loading}
              >
                {loading ? 'Importando…' : 'Selecionar arquivo…'}
              </button>
            </div>
          )}

          {tab === 'code' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p className="hint">
                Cole o código DataWindow abaixo. As colunas, posições e alinhamentos serão extraídos.
              </p>
              <textarea
                rows={10}
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Cole o código DataWindow aqui…"
              />
            </div>
          )}

          {error && (
            <p style={{ color: 'var(--error-text)', fontSize: 13, margin: 0 }}>{error}</p>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            {tab === 'srd' ? 'Fechar' : 'Cancelar'}
          </button>
          {tab === 'code' && (
            <button className="btn btn-primary" onClick={handleCode}>
              Importar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
