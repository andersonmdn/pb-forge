import { useState, useRef, useEffect } from 'react';
import type { Column, PBAlignment } from '../types';

const ALIGN_OPTS: { value: PBAlignment; title: string }[] = [
  { value: 0, title: 'Alinhar à esquerda' },
  { value: 2, title: 'Centralizar' },
  { value: 1, title: 'Alinhar à direita' },
  { value: 3, title: 'Justificar' },
];

const ALIGN_NAMES: Record<PBAlignment, string> = {
  0: 'Esquerda',
  1: 'Direita',
  2: 'Centro',
  3: 'Justificado',
};

function AlignIcon({ value }: { value: PBAlignment }) {
  switch (value) {
    case 0: return (
      <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true">
        <rect x="0" y="0" width="14" height="2" fill="currentColor"/>
        <rect x="0" y="4" width="8"  height="2" fill="currentColor"/>
        <rect x="0" y="8" width="11" height="2" fill="currentColor"/>
      </svg>
    );
    case 1: return (
      <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true">
        <rect x="0" y="0" width="14" height="2" fill="currentColor"/>
        <rect x="6" y="4" width="8"  height="2" fill="currentColor"/>
        <rect x="3" y="8" width="11" height="2" fill="currentColor"/>
      </svg>
    );
    case 2: return (
      <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true">
        <rect x="0" y="0" width="14" height="2" fill="currentColor"/>
        <rect x="3" y="4" width="8"  height="2" fill="currentColor"/>
        <rect x="1" y="8" width="12" height="2" fill="currentColor"/>
      </svg>
    );
    case 3: return (
      <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true">
        <rect x="0" y="0" width="14" height="2" fill="currentColor"/>
        <rect x="0" y="4" width="14" height="2" fill="currentColor"/>
        <rect x="0" y="8" width="14" height="2" fill="currentColor"/>
      </svg>
    );
  }
}

function AlignPicker({
  value,
  label,
  onChange,
}: {
  value: PBAlignment;
  label: string;
  onChange: (v: PBAlignment) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div className="align-picker" ref={containerRef}>
      <button
        type="button"
        className={`align-picker-btn${open ? ' open' : ''}`}
        title={`${label}: ${ALIGN_NAMES[value]}`}
        aria-label={`${label}: ${ALIGN_NAMES[value]}. Clique para alterar`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <AlignIcon value={value} />
      </button>
      {open && (
        <div className="align-popover" role="listbox">
          {ALIGN_OPTS.map(opt => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={value === opt.value}
              className={`align-popover-opt${value === opt.value ? ' selected' : ''}`}
              onClick={() => { onChange(opt.value); setOpen(false); }}
            >
              <AlignIcon value={opt.value} />
              <span>{ALIGN_NAMES[opt.value]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface Props {
  columns: Column[];
  onColumnChange: (index: number, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) => void;
  onColumnPaste: (startIndex: number, field: 'header' | 'maxChars' | 'mockValue', lines: string[]) => void;
  onAddColumn: (atIndex: number) => void;
  onRemoveColumn: (index: number) => void;
  onReorder: (newColumns: Column[]) => void;
  onDuplicateColumn: (index: number) => void;
  onColumnAlignmentChange: (index: number, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) => void;
  onColumnResetToAuto?: (index: number) => void;
  onRecalculateX?: () => void;
}

export default function StepTwo({
  columns,
  onColumnChange,
  onColumnPaste,
  onAddColumn,
  onRemoveColumn,
  onReorder,
  onDuplicateColumn,
  onColumnAlignmentChange,
  onColumnResetToAuto,
  onRecalculateX,
}: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);
  const dragNode = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    if (openMenuIndex === null) return;
    function handleOutside(e: MouseEvent) {
      if (!(e.target as Element).closest?.('.td-actions')) setOpenMenuIndex(null);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenuIndex(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenuIndex]);

  function handlePaste(
    e: React.ClipboardEvent<HTMLInputElement>,
    index: number,
    field: 'header' | 'maxChars' | 'mockValue'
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
    setOpenMenuIndex(null);
  }

  function isDuplicateName(name: string, index: number) {
    return columns.some((col, i) => i !== index && col.name === name && name !== '');
  }

  function handleMenuAction(action: 'before' | 'after' | 'duplicate' | 'delete', index: number) {
    setOpenMenuIndex(null);
    switch (action) {
      case 'before':    onAddColumn(index);         break;
      case 'after':     onAddColumn(index + 1);     break;
      case 'duplicate': onDuplicateColumn(index);   break;
      case 'delete':    onRemoveColumn(index);       break;
    }
  }

  return (
    <div className="card">
      <div className="step-label">Etapa 2</div>
      <h2>Configurar colunas</h2>
      <p className="hint">
        Preencha o <strong>Header</strong> e o <strong>Máx. Chars</strong>.
        Width e X são calculados automaticamente.
        Arraste pelo ícone <span className="drag-hint">⋮⋮</span> para reordenar.
        Use <strong>⋮</strong> para adicionar, duplicar ou excluir colunas.
      </p>
      <div className="step2-actions">
        <button
          className="btn-recalc-x"
          title="Remove gaps entre colunas mantendo os Widths atuais."
          onClick={onRecalculateX}
        >
          Recalcular X
        </button>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th className="th-drag"></th>
              <th>#</th>
              <th>Name (SQL)</th>
              <th>Header</th>
              <th className="text-right">Máx.</th>
              <th className="text-right col-sep" title="Calculado automaticamente">Width</th>
              <th className="text-right" title="Posição X calculada automaticamente">X</th>
              <th>Valor</th>
              <th className="col-sep th-align" title="Alinhamento do text( — gerado no markup">H.Align</th>
              <th className="th-align" title="Alinhamento do column( — gerado no markup">D.Align</th>
              <th className="th-actions"></th>
            </tr>
          </thead>
          <tbody>
            {columns.map((col, index) => (
              <tr
                key={col.id}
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
                  <span className="drag-handle" title="Arrastar para reordenar">⋮⋮</span>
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
                    placeholder="10"
                    min={1}
                    onChange={e => onColumnChange(index, 'maxChars', e.target.value)}
                    onPaste={e => handlePaste(e, index, 'maxChars')}
                  />
                </td>
                <td className="td-calc td-width col-sep">
                  {col.widthMode === 'custom' && col.customWidth !== undefined ? (
                    <span className="width-custom">
                      <span className="width-custom-label">✦ {col.customWidth}</span>
                      <button
                        className="width-reset-btn"
                        title="Restaurar largura automática"
                        onClick={() => onColumnResetToAuto?.(index)}
                      >↺</button>
                    </span>
                  ) : (
                    col.width ?? '—'
                  )}
                </td>
                <td className="td-calc td-x">{col.x ?? '—'}</td>
                <td className="td-mock">
                  <input
                    type="text"
                    className="input-mock"
                    value={col.mockValue ?? ''}
                    placeholder="Automático"
                    onChange={e => onColumnChange(index, 'mockValue', e.target.value)}
                    onPaste={e => handlePaste(e, index, 'mockValue')}
                  />
                </td>
                <td className="td-align td-halign col-sep">
                  <AlignPicker
                    value={col.textAlignment ?? 2}
                    label="H.Align"
                    onChange={v => onColumnAlignmentChange(index, 'textAlignment', v)}
                  />
                </td>
                <td className="td-align td-dalign">
                  <AlignPicker
                    value={col.columnAlignment ?? 0}
                    label="D.Align"
                    onChange={v => onColumnAlignmentChange(index, 'columnAlignment', v)}
                  />
                </td>
                <td className="td-actions">
                  <button
                    className="btn-menu"
                    title="Ações da coluna"
                    aria-haspopup="menu"
                    aria-expanded={openMenuIndex === index}
                    onClick={e => {
                      e.stopPropagation();
                      setOpenMenuIndex(openMenuIndex === index ? null : index);
                    }}
                  >
                    ⋮
                  </button>
                  {openMenuIndex === index && (
                    <div className="col-menu" role="menu">
                      <button role="menuitem" onClick={() => handleMenuAction('before', index)}>
                        Adicionar antes
                      </button>
                      <button role="menuitem" onClick={() => handleMenuAction('after', index)}>
                        Adicionar depois
                      </button>
                      <button role="menuitem" onClick={() => handleMenuAction('duplicate', index)}>
                        Duplicar
                      </button>
                      <div className="col-menu-divider" />
                      <button
                        role="menuitem"
                        disabled={!col.widthMode || col.widthMode === 'auto'}
                        onClick={() => { onColumnResetToAuto?.(index); setOpenMenuIndex(null); }}
                      >
                        Restaurar Width automático
                      </button>
                      <div className="col-menu-divider" />
                      <button
                        role="menuitem"
                        className="menu-item-danger"
                        onClick={() => handleMenuAction('delete', index)}
                      >
                        Excluir
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={11}>
                <button className="btn-add-footer" onClick={() => onAddColumn(columns.length)}>
                  ⊕ Adicionar coluna
                </button>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
