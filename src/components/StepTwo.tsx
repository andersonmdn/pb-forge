import { useState, useRef, Fragment } from 'react';
import type { Column } from '../types';

interface Props {
  columns: Column[];
  onColumnChange: (index: number, field: 'name' | 'header' | 'maxChars', value: string) => void;
  onColumnPaste: (startIndex: number, field: 'header' | 'maxChars', lines: string[]) => void;
  onAddColumn: (atIndex: number) => void;
  onRemoveColumn: (index: number) => void;
  onReorder: (newColumns: Column[]) => void;
}

export default function StepTwo({
  columns,
  onColumnChange,
  onColumnPaste,
  onAddColumn,
  onRemoveColumn,
  onReorder,
}: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragNode = useRef<HTMLTableRowElement | null>(null);

  function handlePaste(
    e: React.ClipboardEvent<HTMLInputElement>,
    index: number,
    field: 'header' | 'maxChars'
  ) {
    const text = e.clipboardData.getData('text');
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const trimmed = lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines;
    if (trimmed.length <= 1) return;
    e.preventDefault();
    onColumnPaste(index, field, trimmed);
  }

  function handleDragStart(e: React.DragEvent, index: number) {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    // Pequeno delay para o browser capturar o snapshot da linha original
    const row = e.currentTarget as HTMLTableRowElement;
    dragNode.current = row;
    setTimeout(() => row.classList.add('dragging'), 0);
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (index !== dragIndex) setDragOverIndex(index);
  }

  function handleDrop(e: React.DragEvent, dropIndex: number) {
    e.preventDefault();
    if (dragIndex === null || dragIndex === dropIndex) {
      resetDrag();
      return;
    }
    const next = [...columns];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    onReorder(next);
    resetDrag();
  }

  function handleDragEnd() {
    dragNode.current?.classList.remove('dragging');
    resetDrag();
  }

  function resetDrag() {
    setDragIndex(null);
    setDragOverIndex(null);
    dragNode.current = null;
  }

  function isDuplicateName(name: string, index: number) {
    return columns.some((col, i) => i !== index && col.name === name && name !== '');
  }

  return (
    <div className="card">
      <div className="step-label">Etapa 2</div>
      <h2>Configurar colunas</h2>
      <p className="hint">
        Preencha o <strong>Header</strong> e o <strong>Máx. Chars</strong>.
        Width e X são calculados automaticamente.
        Arraste pelo ícone <span className="drag-hint">⋮⋮</span> para reordenar.
      </p>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th className="th-drag"></th>
              <th>#</th>
              <th>Name (SQL)</th>
              <th>Header</th>
              <th className="text-right">Máx.</th>
              <th className="text-right">Width</th>
              <th className="text-right">X</th>
              <th className="th-del"></th>
            </tr>
          </thead>
          <tbody>
            <tr className="insert-row">
              <td colSpan={8}>
                <button className="btn-insert" onClick={() => onAddColumn(0)}>
                  + Adicionar coluna
                </button>
              </td>
            </tr>

            {columns.map((col, index) => (
              <Fragment key={col.id}>
                <tr
                  className={[
                    'col-row',
                    dragIndex === index ? 'dragging' : '',
                    dragOverIndex === index && dragIndex !== index ? 'drag-over' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  draggable
                  onDragStart={e => handleDragStart(e, index)}
                  onDragOver={e => handleDragOver(e, index)}
                  onDrop={e => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                >
                  <td className="td-drag">
                    <span className="drag-handle" title="Arrastar para reordenar">
                      ⋮⋮
                    </span>
                  </td>
                  <td className="td-num">{index + 1}</td>
                  <td className="td-name">
                    <input
                      type="text"
                      className={`input-name${isDuplicateName(col.name, index) ? ' input-error' : ''}`}
                      value={col.name}
                      placeholder="nome_coluna"
                      onChange={e => onColumnChange(index, 'name', e.target.value)}
                      title={isDuplicateName(col.name, index) ? 'Nome duplicado' : ''}
                    />
                  </td>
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
                  <td className="td-del">
                    <button
                      className="btn-delete"
                      title="Remover coluna"
                      onClick={() => onRemoveColumn(index)}
                    >
                      ✕
                    </button>
                  </td>
                </tr>

                <tr className="insert-row">
                  <td colSpan={8}>
                    <button className="btn-insert" onClick={() => onAddColumn(index + 1)}>
                      + Adicionar coluna
                    </button>
                  </td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
