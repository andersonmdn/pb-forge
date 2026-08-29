import { useRef, useState } from 'react';
import type { Column, ImportResult } from '../../types';
import { parseColumns } from '../../lib/parser';
import { importFromText, importFromFile } from '../../lib/dw-column-importer';
import type { ImportOptions } from '../../lib/dw-column-importer';

type Tab = 'names' | 'code' | 'srd';

interface Props {
  onParsed: (columns: Column[], label: string) => void;
}

export function StepOneChip({ count, label, onReset }: { count: number; label: string; onReset: () => void }) {
  return (
    <div className="step1-chip">
      <span className="step-label" style={{ marginBottom: 0 }}>Etapa 1</span>
      <span className="step1-chip-check">✓</span>
      <span className="step1-chip-meta">
        {count} {count === 1 ? 'coluna' : 'colunas'}{label ? ` · ${label}` : ''}
      </span>
      <button className="btn btn-secondary step1-chip-btn" onClick={onReset}>
        Alterar
      </button>
    </div>
  );
}

export default function StepOne({ onParsed }: Props) {
  const [tab, setTab] = useState<Tab>('names');

  // Tab Nomes
  const [namesText, setNamesText] = useState('');
  const [namesError, setNamesError] = useState('');

  // Tab Código DW / Arquivo SRD compartilham opções e summary
  const [dwCode, setDwCode] = useState('');
  const [maxStrategy, setMaxStrategy] = useState<ImportOptions['maxStrategy']>('empty');
  const [dwError, setDwError] = useState('');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [pendingColumns, setPendingColumns] = useState<Column[] | null>(null);

  // Drag-and-drop SRD
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [srdFileName, setSrdFileName] = useState('');

  function handleNamesParse() {
    setNamesError('');
    try {
      onParsed(parseColumns(namesText), 'Nomes');
    } catch (e) {
      setNamesError((e as Error).message);
    }
  }

  function resetImport() {
    setImportResult(null);
    setPendingColumns(null);
    setDwError('');
  }

  function applyImport(result: ImportResult) {
    if (result.columns.length === 0) {
      setDwError('Nenhuma coluna encontrada. Verifique se o conteúdo é uma DataWindow válida.');
      return;
    }
    setImportResult(result);
    setPendingColumns(result.columns);
    setDwError('');
  }

  function handleImportCode() {
    resetImport();
    try {
      const result = importFromText(dwCode, { maxStrategy });
      applyImport(result);
    } catch (e) {
      setDwError((e as Error).message);
    }
  }

  async function handleImportFile(file: File) {
    resetImport();
    setSrdFileName(file.name);
    try {
      const result = await importFromFile(file, { maxStrategy });
      applyImport(result);
    } catch (e) {
      setDwError((e as Error).message);
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleImportFile(file);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleImportFile(file);
  }

  function handleContinue() {
    if (!pendingColumns) return;
    const label = tab === 'srd' ? (srdFileName || 'Arquivo SRD') : 'Código DW';
    onParsed(pendingColumns, label);
  }

  const importOpts = (
    <label className="step1-max-toggle">
      <input
        type="checkbox"
        checked={maxStrategy === 'calculate'}
        onChange={e => {
          setMaxStrategy(e.target.checked ? 'calculate' : 'empty');
          resetImport();
        }}
      />
      Tentar calcular MAX a partir da geometria
    </label>
  );

  return (
    <div className="card">
      <div className="step-label">Etapa 1</div>
      <h2>Importar DataWindow</h2>

      <div className="step1-tabs">
        <button
          className={`step1-tab${tab === 'names' ? ' active' : ''}`}
          onClick={() => { setTab('names'); resetImport(); }}
        >
          Nomes
        </button>
        <button
          className={`step1-tab${tab === 'code' ? ' active' : ''}`}
          onClick={() => { setTab('code'); resetImport(); }}
        >
          Código DW
        </button>
        <button
          className={`step1-tab${tab === 'srd' ? ' active' : ''}`}
          onClick={() => { setTab('srd'); resetImport(); setSrdFileName(''); }}
        >
          Arquivo .SRD
        </button>
      </div>

      {tab === 'names' && (
        <>
          <textarea
            rows={8}
            value={namesText}
            onChange={e => setNamesText(e.target.value)}
            placeholder={'Cole aqui os nomes das colunas, um por linha.\n\nExemplo:\nnumpe\nnome\ncpf\ndata_nascimento\ncidade'}
          />
          <div className="btn-row">
            <button className="btn btn-primary" onClick={handleNamesParse}>
              Processar colunas
            </button>
          </div>
          {namesError && <div className="msg msg-error">{namesError}</div>}
        </>
      )}

      {tab === 'code' && (
        <>
          <textarea
            rows={12}
            value={dwCode}
            onChange={e => { setDwCode(e.target.value); resetImport(); }}
            placeholder={'Cole aqui o código completo da DataWindow.\n\nExemplo:\nrelease 20;\ndatawindow(...)\ntable(...)\ncolumn(band=detail ...)\ntext(band=header ...)'}
          />
          {importOpts}
          <div className="btn-row">
            <button className="btn btn-primary" onClick={handleImportCode} disabled={!dwCode.trim()}>
              Importar
            </button>
          </div>
          {dwError && <div className="msg msg-error">{dwError}</div>}
          {importResult && (
            <ImportSummaryPanel result={importResult} onContinue={handleContinue} />
          )}
        </>
      )}

      {tab === 'srd' && (
        <>
          <div
            className={`step1-dropzone${isDragging ? ' dragging' : ''}`}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".srd,.sr,.pbl"
              style={{ display: 'none' }}
              onChange={handleFileInput}
            />
            {srdFileName ? (
              <span className="step1-filename">{srdFileName}</span>
            ) : (
              <span className="step1-drop-hint">
                Arraste um arquivo <strong>.srd</strong> aqui ou clique para selecionar
              </span>
            )}
          </div>
          {importOpts}
          {dwError && <div className="msg msg-error">{dwError}</div>}
          {importResult && (
            <ImportSummaryPanel result={importResult} onContinue={handleContinue} />
          )}
        </>
      )}
    </div>
  );
}

function formatMaxSummary(summary: ImportResult['summary']): string {
  const parts: string[] = [];
  if (summary.columnsWithTypeMax > 0)
    parts.push(`${summary.columnsWithTypeMax} do tipo`);
  if (summary.maxStrategy === 'calculated')
    parts.push('calculado');
  return parts.length > 0 ? parts.join(' · ') : 'vazio';
}

function ImportSummaryPanel({
  result,
  onContinue,
}: {
  result: ImportResult;
  onContinue: () => void;
}) {
  const { summary } = result;
  const hasWarnings =
    summary.columnsWithoutHeader > 0 || summary.headersWithoutColumn > 0;

  return (
    <div className="msg msg-success import-summary">
      <div className="import-summary-title">DataWindow importada</div>
      <div className="import-summary-stats">
        <span>{summary.totalColumns} colunas</span>
        <span className="import-sep">·</span>
        <span>{summary.totalHeaders} headers</span>
        <span className="import-sep">·</span>
        <span>{summary.totalAssociated} associações</span>
        <span className="import-sep">·</span>
        <span>MAX: {formatMaxSummary(summary)}</span>
      </div>
      {hasWarnings && (
        <div className="import-warnings">
          {summary.columnsWithoutHeader > 0 && (
            <div>⚠ {summary.columnsWithoutHeader} coluna(s) sem header correspondente</div>
          )}
          {summary.headersWithoutColumn > 0 && (
            <div>⚠ {summary.headersWithoutColumn} header(s) sem coluna correspondente</div>
          )}
        </div>
      )}
      <div className="btn-row" style={{ marginTop: 12 }}>
        <button className="btn btn-success" onClick={onContinue}>
          Continuar para Etapa 2
        </button>
      </div>
    </div>
  );
}
