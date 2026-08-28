import { useState, useEffect } from 'react';
import type { Column, PBAlignment } from '../types';
import {
  toCssX,
  toCssWidth,
  CSS_ROW_HEIGHT,
  DW_FONT_LF_HEIGHT,
  DW_SCALE_X,
  DW_MIN_COLUMN_WIDTH,
  toCssFontSize,
} from '../lib/dw-coords';
import { AlignPopover } from './AlignPopover';

interface Props {
  columns: Column[];
  zoom?: number;
  onColumnResizeStart?: () => void;
  onColumnWidthChange?: (colId: string, newWidthPBU: number) => void;
  onColumnResetToAuto?: (colId: string) => void;
  onColumnAlignmentChange?: (colId: string, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) => void;
}

interface ResizeState {
  colId: string;
  startX: number;
  startWidthPBU: number;
  currentWidthPBU: number;
  mouseX: number;
  mouseY: number;
}

interface AlignPopoverState {
  colId: string;
  field: 'textAlignment' | 'columnAlignment';
  value: PBAlignment;
  anchor: { x: number; y: number };
}

function alignToJustify(a: PBAlignment): string {
  if (a === 1) return 'flex-end';
  if (a === 2) return 'center';
  return 'flex-start'; // 0=Left, 3=Justify (justify sem efeito real em flex single-line)
}

function placeholder(col: Column): string {
  if (col.mockValue?.trim()) return col.mockValue;
  const n = col.name.toLowerCase();
  const max = Math.min(parseInt(col.maxChars, 10) || 8, 22);
  if (/num|id|cod|seq|matricula|mat/.test(n)) return '12345'.slice(0, max);
  if (/data|dt/.test(n)) return '01/01/2025';
  if (/nome|desc|razao|fantasia/.test(n)) return 'Exemplo de Texto';
  if (/cpf/.test(n)) return '000.000.000-00';
  if (/cnpj/.test(n)) return '00.000.000/0001-00';
  if (/cep/.test(n)) return '00000-000';
  return col.name.slice(0, max);
}

export default function Preview({
  columns,
  zoom = 1,
  onColumnResizeStart,
  onColumnWidthChange,
  onColumnResetToAuto,
  onColumnAlignmentChange,
}: Props) {
  const [resizing, setResizing] = useState<ResizeState | null>(null);
  const [alignPopover, setAlignPopover] = useState<AlignPopoverState | null>(null);

  const valid = columns.filter(col => col.width !== null && col.x !== null);

  useEffect(() => {
    if (!resizing) return;

    function onMouseMove(e: MouseEvent) {
      setResizing(prev => {
        if (!prev) return null;
        const deltaCSS = e.clientX - prev.startX;
        const deltaPBU = deltaCSS / (DW_SCALE_X * zoom);
        const newWidth = Math.max(DW_MIN_COLUMN_WIDTH, Math.round(prev.startWidthPBU + deltaPBU));
        onColumnWidthChange?.(prev.colId, newWidth);
        return { ...prev, currentWidthPBU: newWidth, mouseX: e.clientX, mouseY: e.clientY };
      });
    }

    function onMouseUp() {
      setResizing(null);
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [resizing, zoom, onColumnWidthChange]);

  if (valid.length === 0) {
    return (
      <div className="card preview-card">
        <h2>Preview</h2>
        <p className="hint">Preencha os campos para ver o preview.</p>
      </div>
    );
  }

  const last = valid[valid.length - 1];
  const canvasWidth = toCssX(last.x! + last.width!) * zoom;
  const rowH = CSS_ROW_HEIGHT * zoom;
  const fontSize = toCssFontSize(DW_FONT_LF_HEIGHT);
  const interactive = !!onColumnWidthChange;
  const alignable = !!onColumnAlignmentChange;

  function handleCellClick(
    e: React.MouseEvent,
    colId: string,
    field: 'textAlignment' | 'columnAlignment',
    currentValue: PBAlignment,
  ) {
    e.stopPropagation();
    const popW = 148, popH = 200;
    let x = e.clientX;
    let y = e.clientY + 4;
    if (x + popW > window.innerWidth) x = e.clientX - popW;
    if (y + popH > window.innerHeight) y = e.clientY - popH - 4;
    setAlignPopover({ colId, field, value: currentValue, anchor: { x, y } });
  }

  function Band({ type, rowIndex }: { type: 'header' | 'detail'; rowIndex?: number }) {
    const isHeader = type === 'header';
    return (
      <div className="pb-band" style={{ width: canvasWidth, height: rowH }}>
        {valid.map(col => {
          const left  = toCssX(col.x!) * zoom;
          const width = toCssWidth(col.width!) * zoom;
          const alignment = isHeader
            ? (col.textAlignment ?? 2)
            : (col.columnAlignment ?? 0);
          const justifyContent = alignToJustify(alignment);
          const isBeingResized = resizing?.colId === col.id;
          const field: 'textAlignment' | 'columnAlignment' = isHeader ? 'textAlignment' : 'columnAlignment';
          return (
            <div
              key={col.id + (rowIndex ?? '')}
              className={[
                'pb-cell',
                isHeader ? 'pb-cell-hdr' : 'pb-cell-det',
                isBeingResized ? 'pb-cell-resizing' : '',
                alignable ? 'pb-cell-clickable' : '',
              ].filter(Boolean).join(' ')}
              style={{ left, width, height: rowH, fontSize, justifyContent }}
              title={isHeader ? col.header : placeholder(col)}
              onClick={alignable ? e => handleCellClick(e, col.id, field, alignment) : undefined}
            >
              {isHeader ? col.header : placeholder(col)}
              {interactive && (
                <div
                  className={`pb-resize-handle${isBeingResized ? ' pb-resize-active' : ''}`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onColumnResizeStart?.();
                    setResizing({
                      colId: col.id,
                      startX: e.clientX,
                      startWidthPBU: col.width!,
                      currentWidthPBU: col.width!,
                      mouseX: e.clientX,
                      mouseY: e.clientY,
                    });
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onColumnResetToAuto?.(col.id);
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const bands: { type: 'header' | 'detail'; label: string }[] = [
    { type: 'header', label: 'Header' },
    { type: 'detail', label: 'Detail' },
    { type: 'detail', label: '' },
  ];

  return (
    <div className="card preview-card">
      <h2>Preview</h2>
      <p className="hint">
        Simulação visual do DataWindow. Posições e larguras proporcionais às coordenadas
        calculadas (escala {(100 * DW_SCALE_X * zoom).toFixed(0)}%).
        {interactive && ' Arraste a borda direita para redimensionar · Duplo clique para restaurar Auto.'}
        {alignable && ' Clique no Header ou Detail para editar o alinhamento.'}
      </p>

      <div className={`pb-frame${resizing ? ' pb-frame-resizing' : ''}`}>
        <div className="pb-labels">
          {bands.map(({ label }, i) => (
            <div key={i} className="pb-label" style={{ height: rowH }}>
              {label}
            </div>
          ))}
        </div>

        <div className="pb-scroll">
          {bands.map(({ type }, i) => (
            <Band key={i} type={type} rowIndex={i} />
          ))}
        </div>
      </div>

      {resizing && (
        <div
          className="pb-resize-tooltip"
          style={{
            position: 'fixed',
            left: resizing.mouseX + 12,
            top: resizing.mouseY - 28,
            pointerEvents: 'none',
          }}
        >
          {resizing.currentWidthPBU} PBU
        </div>
      )}

      {alignPopover && (
        <AlignPopover
          value={alignPopover.value}
          onChange={v => {
            onColumnAlignmentChange?.(alignPopover.colId, alignPopover.field, v);
            setAlignPopover(null);
          }}
          onClose={() => setAlignPopover(null)}
          anchor={alignPopover.anchor}
        />
      )}
    </div>
  );
}
