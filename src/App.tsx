import { useState } from 'react';
import type { Column } from './types';
import { recalculate } from './lib/calculator';
import StepOne from './components/StepOne';
import StepTwo from './components/StepTwo';
import StepThree from './components/StepThree';
import './index.css';

export default function App() {
  const [columns, setColumns] = useState<Column[]>([]);
  const [result, setResult] = useState('');

  function handleParsed(parsed: Column[]) {
    setColumns(parsed);
    setResult('');
  }

  function handleColumnChange(index: number, field: 'header' | 'maxChars', value: string) {
    const updated = columns.map((col, i) =>
      i === index ? { ...col, [field]: value } : col
    );
    setColumns(recalculate(updated));
  }

  function handleColumnPaste(startIndex: number, field: 'header' | 'maxChars', lines: string[]) {
    const updated = columns.map((col, i) => {
      const lineIndex = i - startIndex;
      if (lineIndex < 0 || lineIndex >= lines.length) return col;
      return { ...col, [field]: lines[lineIndex] };
    });
    setColumns(recalculate(updated));
  }

  return (
    <div className="container">
      <h1>DataWindow Generator</h1>
      <p className="subtitle">
        Gera automaticamente <code>text(band=header)</code> e{' '}
        <code>column(band=detail)</code> a partir de uma lista de colunas.
      </p>

      <StepOne onParsed={handleParsed} />

      {columns.length > 0 && (
        <StepTwo
          columns={columns}
          onColumnChange={handleColumnChange}
          onColumnPaste={handleColumnPaste}
          onGenerate={setResult}
        />
      )}

      {result && <StepThree result={result} />}
    </div>
  );
}
