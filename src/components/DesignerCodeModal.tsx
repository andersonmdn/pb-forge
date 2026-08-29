import { useState } from 'react';

interface Props {
  result: string;
  onClose: () => void;
}

export default function DesignerCodeModal({ result, onClose }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore — browser may block clipboard access
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-dialog" style={{ maxWidth: 700 }}>
        <div className="modal-header">
          <h2>Código DataWindow</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ gap: 10 }}>
          <p className="hint">Código gerado pronto para colar no PowerBuilder.</p>
          <textarea
            id="result-output"
            readOnly
            value={result}
            style={{ height: 340 }}
            onClick={e => (e.target as HTMLTextAreaElement).select()}
          />
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Fechar</button>
          <button
            className={`btn ${copied ? 'btn-success' : 'btn-primary'}`}
            onClick={handleCopy}
          >
            {copied ? '✓ Copiado!' : 'Copiar'}
          </button>
        </div>
      </div>
    </div>
  );
}
