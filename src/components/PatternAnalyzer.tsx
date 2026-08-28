import { useRef, useState } from 'react';
import type { CompanyProfile } from '../analyzer/types';
import { DEFAULT_ANALYZER_CONFIG } from '../analyzer/types';
import type { WorkerOutMessage } from '../analyzer/worker-protocol';
import { FrequencyBar } from './analyzer/FrequencyBar';
import { DistributionCard } from './analyzer/DistributionCard';
import { PatternCard } from './analyzer/PatternCard';
import { ProgressView } from './analyzer/ProgressView';
import AnalyzerWorker from '../analyzer/worker.ts?worker';

type ViewState = 'idle' | 'analyzing' | 'done' | 'error';

interface ProgressState {
  fileIndex: number;
  totalFiles: number;
  fileName: string;
  objects: number;
}

export function PatternAnalyzer() {
  const [view, setView] = useState<ViewState>('idle');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<ProgressState>({ fileIndex: 0, totalFiles: 0, fileName: '', objects: 0 });
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [textReport, setTextReport] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const workerRef = useRef<Worker | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    setFiles(selected);
  }

  function handleAnalyze() {
    if (files.length === 0) return;

    const worker = new AnalyzerWorker();
    workerRef.current = worker;

    setView('analyzing');
    setProfile(null);
    setErrorMsg('');

    worker.onmessage = (e: MessageEvent<WorkerOutMessage>) => {
      const msg = e.data;
      if (msg.type === 'progress') {
        setProgress({
          fileIndex: msg.fileIndex,
          totalFiles: msg.totalFiles,
          fileName: msg.fileName,
          objects: msg.objects,
        });
      } else if (msg.type === 'result') {
        setProfile(msg.profile);
        setTextReport(msg.textReport);
        setView('done');
        worker.terminate();
        workerRef.current = null;
      } else if (msg.type === 'error') {
        setErrorMsg(msg.message);
        setView('error');
        worker.terminate();
        workerRef.current = null;
      }
    };

    worker.postMessage({ type: 'analyze', files, config: DEFAULT_ANALYZER_CONFIG });
  }

  function handleCancel() {
    workerRef.current?.postMessage({ type: 'cancel' });
    workerRef.current?.terminate();
    workerRef.current = null;
    setView('idle');
  }

  function handleExportJson() {
    if (!profile) return;
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'company-pattern-profile.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportText() {
    if (!textReport) return;
    const blob = new Blob([textReport], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'company-pattern-report.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleReset() {
    setView('idle');
    setFiles([]);
    setProfile(null);
    setTextReport('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  return (
    <div className="analyzer-root">
      {view === 'idle' && (
        <div className="card analyzer-card">
          <h2 className="analyzer-title">Pattern Analyzer</h2>
          <p className="analyzer-subtitle">
            Analise arquivos PowerBuilder/DataWindow localmente para descobrir os padrões da empresa.
            O processamento ocorre inteiramente no navegador — nenhum dado é enviado para servidores externos.
          </p>

          <div className="analyzer-file-section">
            <label className="btn btn-secondary analyzer-file-btn">
              Selecionar arquivos
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFilesSelected}
                style={{ display: 'none' }}
              />
            </label>

            {files.length > 0 && (
              <div className="analyzer-file-list">
                <span className="analyzer-file-count">{files.length} arquivo{files.length !== 1 ? 's' : ''} selecionado{files.length !== 1 ? 's' : ''}</span>
                <ul className="analyzer-filenames">
                  {files.slice(0, 10).map((f, i) => (
                    <li key={i}>{f.name}</li>
                  ))}
                  {files.length > 10 && <li className="text-muted">...e mais {files.length - 10}</li>}
                </ul>
              </div>
            )}
          </div>

          <button
            className="btn btn-primary"
            onClick={handleAnalyze}
            disabled={files.length === 0}
          >
            Analisar padrões
          </button>
        </div>
      )}

      {view === 'analyzing' && (
        <div className="card analyzer-card">
          <ProgressView
            fileIndex={progress.fileIndex}
            totalFiles={progress.totalFiles}
            fileName={progress.fileName}
            objects={progress.objects}
            onCancel={handleCancel}
          />
        </div>
      )}

      {view === 'error' && (
        <div className="card analyzer-card">
          <div className="error-msg">
            <strong>Erro durante a análise:</strong> {errorMsg}
          </div>
          <button className="btn btn-secondary" onClick={handleReset} style={{ marginTop: '1rem' }}>
            Tentar novamente
          </button>
        </div>
      )}

      {view === 'done' && profile && (
        <div className="analyzer-results">
          <div className="analyzer-results-header">
            <div className="analyzer-results-summary">
              <span className="analyzer-stat-big">{profile.source.objects.toLocaleString()}</span>
              <span className="text-muted">objetos analisados em {profile.source.files} arquivo{profile.source.files !== 1 ? 's' : ''}</span>
            </div>
            <div className="analyzer-results-actions">
              <button className="btn btn-secondary" onClick={handleExportJson}>Exportar JSON</button>
              <button className="btn btn-secondary" onClick={handleExportText}>Exportar Relatório</button>
              <button className="btn btn-secondary" onClick={handleReset}>Nova análise</button>
            </div>
          </div>

          <div className="analyzer-bands">
            <BandSection title="Header" band={profile.header} />
            <BandSection title="Detail" band={profile.detail} />
          </div>

          <div className="analyzer-section">
            <h3 className="analyzer-section-title">Geometry</h3>
            <DistributionCard title="Gap entre colunas (PBU)" report={profile.geometry.gaps} />
          </div>

          <div className="analyzer-section">
            <h3 className="analyzer-section-title">Naming</h3>
            <div className="analyzer-grid-2">
              <FrequencyBar title="Prefixos" entries={profile.naming.prefixes} />
              <FrequencyBar title="Sufixos" entries={profile.naming.suffixes} />
            </div>
          </div>

          {profile.outliers.length > 0 && (
            <div className="analyzer-section">
              <h3 className="analyzer-section-title">Outliers</h3>
              <div className="outlier-list">
                {profile.outliers.slice(0, 15).map((o, i) => (
                  <div key={i} className="outlier-row">
                    <span className="outlier-band">{o.band}</span>
                    <span className="outlier-prop">{o.property}</span>
                    <span className="outlier-value">{o.value}</span>
                    <span className="outlier-pct">{o.percentage.toFixed(2)}%</span>
                    <span className="text-muted">{o.count}x</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface BandSectionProps {
  title: string;
  band: CompanyProfile['header'];
}

function BandSection({ title, band }: BandSectionProps) {
  return (
    <div className="analyzer-section">
      <h3 className="analyzer-section-title">
        {title}
        <span className="analyzer-section-count">{band.count.toLocaleString()} objetos</span>
      </h3>

      <div className="analyzer-grid-2">
        <FrequencyBar title="Alignment" entries={band.alignment} />
        <FrequencyBar title="Font Face" entries={band.font.face} />
        <FrequencyBar title="Font Height" entries={band.font.height} />
        <FrequencyBar title="Font Weight" entries={band.font.weight} />
        <FrequencyBar title="Border" entries={band.border} />
        <FrequencyBar title="Background Mode" entries={band.background.mode} />
        {band.format && band.format.length > 0 && (
          <FrequencyBar title="Format" entries={band.format} />
        )}
        {band.edit && band.edit.case.length > 0 && (
          <FrequencyBar title="Edit Case" entries={band.edit.case} />
        )}
      </div>

      <DistributionCard title="Largura (PBU)" report={band.width} />

      {band.patterns.length > 0 && (
        <div className="pattern-section">
          <h4 className="freq-title">Padrões detectados</h4>
          <div className="pattern-grid">
            {band.patterns.slice(0, 6).map((p, i) => (
              <PatternCard key={p.id} pattern={p} rank={i + 1} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
