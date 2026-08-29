import { useState } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, SelectionType } from '../../types';

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  texts: DWText[];
  rows: DesignerRow[];
  selectedId: string | null;
  selectedType: SelectionType | null;
  onSelect: (id: string, type: SelectionType) => void;
  onReorder: (newColumns: Column[]) => void;
}

export default function DesignerLayers({
  columns, groups, texts, rows, selectedId, selectedType, onSelect, onReorder,
}: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  function handleDragStart(e: React.DragEvent, index: number) {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  }

  function handleDrop(e: React.DragEvent, index: number) {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    const next = [...columns];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(index, 0, moved);
    onReorder(next);
    setDragIndex(null);
    setDragOverIndex(null);
  }

  function handleDragEnd() {
    setDragIndex(null);
    setDragOverIndex(null);
  }

  const validColumns = columns.filter(c => c.width !== null && c.x !== null);
  const headerTexts = texts.filter(t => t.band === 'header');
  const detailTexts = texts.filter(t => t.band === 'detail');
  const headerRows = rows.filter(r => r.band === 'header');
  const detailRows = rows.filter(r => r.band === 'detail');

  const headerColumns = validColumns.filter(c => c.hasHeader !== false);
  const headerEmpty = groups.length === 0 && headerColumns.length === 0 && headerTexts.length === 0 && headerRows.length === 0;
  const detailEmpty = columns.length === 0 && detailTexts.length === 0 && detailRows.length === 0;

  return (
    <div className="designer-layers">
      <div className="designer-layers-header">Objetos</div>
      <div className="designer-layers-body">

        <div className="designer-layers-section">
          <div className="designer-layers-section-title">Header</div>

          {groups.map(group => {
            const count = group.columnIds.length;
            const isSelected = selectedId === group.id && selectedType === 'group';
            return (
              <div
                key={group.id}
                className={`designer-layer-item designer-layer-item--type-group${isSelected ? ' designer-layer-item--selected' : ''}`}
                onClick={() => onSelect(group.id, 'group')}
                title={`Grupo: ${group.title} (${count} coluna${count !== 1 ? 's' : ''})`}
              >
                <span className="designer-layer-item-icon">⬡</span>
                <span className="designer-layer-item-name">{group.title || '(sem título)'}</span>
                <span className="designer-layer-item-badge">grp</span>
              </div>
            );
          })}

          {headerColumns.map(col => {
            const isSelected = selectedId === col.id && selectedType === 'column';
            return (
              <div
                key={col.id}
                className={`designer-layer-item designer-layer-item--type-column${isSelected ? ' designer-layer-item--selected' : ''}`}
                onClick={() => onSelect(col.id, 'column')}
                title={col.header || '(sem header)'}
              >
                <span className="designer-layer-item-icon">T</span>
                <span className="designer-layer-item-name">
                  {col.header || <em style={{ opacity: 0.5 }}>(vazio)</em>}
                </span>
              </div>
            );
          })}

          {headerTexts.map(t => {
            const isSelected = selectedId === t.id && selectedType === 'text';
            return (
              <div
                key={t.id}
                className={`designer-layer-item designer-layer-item--type-text${isSelected ? ' designer-layer-item--selected' : ''}`}
                onClick={() => onSelect(t.id, 'text')}
                title={t.text || '(sem texto)'}
              >
                <span className="designer-layer-item-icon">T</span>
                <span className="designer-layer-item-name">{t.text || <em style={{ opacity: 0.5 }}>(vazio)</em>}</span>
                <span className="designer-layer-item-badge">txt</span>
              </div>
            );
          })}

          {headerRows.map(r => {
            const isSelected = selectedId === r.id && selectedType === 'row';
            return (
              <div
                key={r.id}
                className={`designer-layer-item designer-layer-item--type-row${isSelected ? ' designer-layer-item--selected' : ''}`}
                onClick={() => onSelect(r.id, 'row')}
                title={`Linha Y=${r.y} H=${r.height}`}
              >
                <span className="designer-layer-item-icon">—</span>
                <span className="designer-layer-item-name">Linha Y={r.y}</span>
                <span className="designer-layer-item-badge">row</span>
              </div>
            );
          })}

          {headerEmpty && (
            <div className="designer-layer-item designer-layer-item--invalid" style={{ pointerEvents: 'none' }}>
              <span className="designer-layer-item-name">(sem objetos)</span>
            </div>
          )}
        </div>

        <div className="designer-layers-section">
          <div className="designer-layers-section-title">Detail</div>

          {columns.map((col, index) => {
            const isSelected = selectedId === col.id && selectedType === 'column';
            const isDragOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;
            return (
              <div
                key={col.id}
                className={[
                  'designer-layer-item',
                  'designer-layer-item--type-column',
                  isSelected ? 'designer-layer-item--selected' : '',
                  isDragOver ? 'designer-layer-item--drag-over' : '',
                  col.width === null ? 'designer-layer-item--invalid' : '',
                ].filter(Boolean).join(' ')}
                draggable
                onClick={() => onSelect(col.id, 'column')}
                onDragStart={e => handleDragStart(e, index)}
                onDragOver={e => handleDragOver(e, index)}
                onDrop={e => handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                title={col.name}
              >
                <span className="designer-layer-drag" title="Arrastar para reordenar">⋮⋮</span>
                <span className="designer-layer-item-icon">▣</span>
                <span className="designer-layer-item-name">{col.name || '(sem nome)'}</span>
                {col.hasHeader === false && (
                  <span className="designer-layer-item-badge" title="Sem Header">sem hdr</span>
                )}
              </div>
            );
          })}

          {detailTexts.map(t => {
            const isSelected = selectedId === t.id && selectedType === 'text';
            return (
              <div
                key={t.id}
                className={`designer-layer-item designer-layer-item--type-text${isSelected ? ' designer-layer-item--selected' : ''}`}
                onClick={() => onSelect(t.id, 'text')}
                title={t.text || '(sem texto)'}
              >
                <span className="designer-layer-item-icon">T</span>
                <span className="designer-layer-item-name">{t.text || <em style={{ opacity: 0.5 }}>(vazio)</em>}</span>
                <span className="designer-layer-item-badge">txt</span>
              </div>
            );
          })}

          {detailRows.map(r => {
            const isSelected = selectedId === r.id && selectedType === 'row';
            return (
              <div
                key={r.id}
                className={`designer-layer-item designer-layer-item--type-row${isSelected ? ' designer-layer-item--selected' : ''}`}
                onClick={() => onSelect(r.id, 'row')}
                title={`Linha Y=${r.y} H=${r.height}`}
              >
                <span className="designer-layer-item-icon">—</span>
                <span className="designer-layer-item-name">Linha Y={r.y}</span>
                <span className="designer-layer-item-badge">row</span>
              </div>
            );
          })}

          {detailEmpty && (
            <div className="designer-layer-item designer-layer-item--invalid" style={{ pointerEvents: 'none' }}>
              <span className="designer-layer-item-name">(sem objetos)</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
