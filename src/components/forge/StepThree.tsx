import { useState } from 'react';
import { copyToClipboard, downloadAsText } from '../../lib/exporter';

interface Props {
  result: string;
}

export default function StepThree({ result }: Props) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  async function handleCopy() {
    setError('');
    try {
      await copyToClipboard(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione e copie manualmente (Ctrl+A, Ctrl+C).');
    }
  }

  function handleDownload() {
    downloadAsText(result, 'datawindow.txt');
  }

  return (
    <div className="card">
      <div className="step-label">Etapa 3</div>
      <h2>Código DataWindow</h2>
      {result ? (
        <>
          <textarea id="result-output" readOnly spellCheck={false} value={result} aria-label="Código DataWindow gerado" />
          <div className="btn-row">
            <button
              className={`btn ${copied ? 'btn-success' : 'btn-primary'}`}
              onClick={handleCopy}
              disabled={copied}
            >
              {copied ? '✓ Copiado!' : 'Copiar'}
            </button>
            <button className="btn btn-secondary" onClick={handleDownload}>
              Baixar .txt
            </button>
          </div>
          {copied && (
            <div className="msg msg-success">
              Código copiado — cole diretamente no PowerBuilder.
            </div>
          )}
          {error && <div className="msg msg-error">{error}</div>}
        </>
      ) : (
        <p className="hint">Preencha todos os campos (Header e Máx. Chars) para ver o código gerado.</p>
      )}
    </div>
  );
}
