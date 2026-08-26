import { useState } from 'react';
import type { Column } from '../types';
import { generate } from '../lib/generator';

interface Props {
  columns: Column[];
  onColumnChange: (index: number, field: 'header' | 'maxChars', value: string) => void;
  onColumnPaste: (startIndex: number, field: 'header' | 'maxChars', lines: string[]) => void;
  onGenerate: (code: string) => void;
}

export default function StepTwo({ columns, onColumnChange, onColumnPaste, onGenerate }: Props) {
  const [error, setError] = useState('');

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>, index: number, field: 'header' | 'maxChars') {
    const text = e.clipboardData.getData('text');
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const trimmed = lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines;
    if (trimmed.length <= 1) return;
    e.preventDefault();
    onColumnPaste(index, field, trimmed);
  }

  function handleGenerate() {
    setError('');
    try {
      onGenerate(generate(columns));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="card">
      <div className="step-label">Etapa 2</div>
      <h2>Configurar colunas</h2>
      <p className="hint">
        Preencha o <strong>Header</strong> e o <strong>Máx. Chars</strong>.
        Width e X são calculados automaticamente.
      </p>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Name (SQL)</th>
              <th>Header</th>
              <th className="text-right">Máx. Chars</th>
              <th className="text-right">Width</th>
              <th className="text-right">X</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((col, index) => (
              <tr key={col.name}>
                <td className="td-num">{index + 1}</td>
                <td className="td-name"><code>{col.name}</code></td>
                <td className="td-header">
                  <input
                    type="text"
                    className="input-header"
                    value={col.header}
                    placeholder="Texto do cabeçalho"
                    onChange={e => onColumnChange(index, 'header', e.target.value)}
                    onPaste={e => handlePaste(e, index, 'header')}
                  />
                </td>
                <td className="td-max">
                  <input
                    type="number"
                    className="input-max"
                    value={col.maxChars}
                    placeholder="ex: 10"
                    min={1}
                    onChange={e => onColumnChange(index, 'maxChars', e.target.value)}
                    onPaste={e => handlePaste(e, index, 'maxChars')}
                  />
                </td>
                <td className="td-calc">{col.width ?? '—'}</td>
                <td className="td-calc">{col.x ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="btn-row">
        <button className="btn btn-success" onClick={handleGenerate}>
          Gerar código
        </button>
      </div>
      {error && <div className="msg msg-error">{error}</div>}
    </div>
  );
}
