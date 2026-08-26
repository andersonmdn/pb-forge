import { useState } from 'react';
import type { Column } from '../types';
import { parseColumns } from '../lib/parser';

interface Props {
  onParsed: (columns: Column[]) => void;
}

export default function StepOne({ onParsed }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  function handleParse() {
    setError('');
    try {
      onParsed(parseColumns(text));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="card">
      <div className="step-label">Etapa 1</div>
      <h2>Colar colunas</h2>
      <textarea
        rows={8}
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={'Cole aqui os nomes das colunas, um por linha.\n\nExemplo:\nnumpe\nnome\ncpf\ndata_nascimento\ncidade'}
      />
      <div className="btn-row">
        <button className="btn btn-primary" onClick={handleParse}>
          Processar colunas
        </button>
      </div>
      {error && <div className="msg msg-error">{error}</div>}
    </div>
  );
}
