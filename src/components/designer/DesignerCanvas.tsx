import { useState, useEffect } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, SelectionType } from '../../types';
import {
  DW_SCALE_X, DW_SCALE_Y,
  DW_OBJ_Y, DW_OBJ_HEIGHT, DW_HEADER_Y_WITH_GROUP, DW_MIN_COLUMN_WIDTH,
  computeGroupGeometry,
} from '../../lib/dw-coords';

type DragKind = 'column-detail' | 'column-header' | 'group' | 'text' | 'row';
type ResizeKind = 'column-detail' | 'column-header' | 'group' | 'text' | 'row';

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  texts: DWText[];
  rows: DesignerRow[];
  zoom: number;
  selectedId: string | null;
  selectedType: SelectionType | null;
  onObjectSelect: (id: string, type: SelectionType) => void;
  onDeselect: () => void;
  onMoveStart: () => void;
  onColumnMove: (colId: string, newX: number, newY: number) => void;
  onColumnHeaderMove: (colId: string, newX: number, newY: number) => void;
  onGroupMove: (groupId: string, newX: number, newY: number) => void;
  onTextMove: (textId: string, newX: number, newY: number) => void;
  onResizeStart: () => void;
  onColumnResizeW: (colId: string, newW: number) => void;
  onColumnResizeH: (colId: string, newH: number) => void;
  onColumnHeaderResizeW: (colId: string, newW: number) => void;
  onColumnHeaderResizeH: (colId: string, newH: number) => void;
  onGroupResizeW: (groupId: string, newW: number) => void;
  onGroupResizeH: (groupId: string, newH: number) => void;
  onTextResizeW: (textId: string, newW: number) => void;
  onTextResizeH: (textId: string, newH: number) => void;
  onColumnResetToAuto: (colId: string) => void;
  onRowMove: (rowId: string, newY: number) => void;
  onRowResizeH: (rowId: string, newH: number) => void;
}

interface DragState {
  id: string;
  kind: DragKind;
  startMouseX: number;
  startMouseY: number;
  startObjX: number;
  startObjY: number;
}

interface ResizeState {
  id: string;
  kind: ResizeKind;
  handle: 'e' | 's';
  startMouseX: number;
  startMouseY: number;
  startW: number;
  startH: number;
}

function alignToJustify(a: number): string {
  if (a === 1) return 'flex-end';
  if (a === 2) return 'center';
  return 'flex-start';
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

function rowEffY(rowId: string | undefined, fallback: number, rows: DesignerRow[]): number {
  if (!rowId) return fallback;
  return rows.find(r => r.id === rowId)?.y ?? fallback;
}
function rowEffH(rowId: string | undefined, fallback: number, rows: DesignerRow[]): number {
  if (!rowId) return fallback;
  return rows.find(r => r.id === rowId)?.height ?? fallback;
}

export default function DesignerCanvas({
  columns, groups, texts, rows, zoom, selectedId, selectedType,
  onObjectSelect, onDeselect,
  onMoveStart, onColumnMove, onColumnHeaderMove, onGroupMove, onTextMove,
  onResizeStart, onColumnResizeW, onColumnResizeH, onColumnHeaderResizeW, onColumnHeaderResizeH,
  onGroupResizeW, onGroupResizeH, onTextResizeW, onTextResizeH,
  onColumnResetToAuto, onRowMove, onRowResizeH,
}: Props) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [resize, setResize] = useState<ResizeState | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  const validColumns = columns.filter(c => c.x !== null && c.width !== null);
  const hasGroups = groups.length > 0;
  const defaultHeaderY = hasGroups ? DW_HEADER_Y_WITH_GROUP : DW_OBJ_Y;

  // Compute header band height
  let headerBandPbu = DW_OBJ_Y + DW_OBJ_HEIGHT + 8;
  for (const col of validColumns) {
    const hy = rowEffY(col.headerRowId, col.headerCustomY ?? defaultHeaderY, rows);
    const hh = rowEffH(col.headerRowId, col.headerCustomHeight ?? DW_OBJ_HEIGHT, rows);
    headerBandPbu = Math.max(headerBandPbu, hy + hh + 8);
  }
  for (const g of groups) {
    const gy = g.customY ?? DW_OBJ_Y;
    const gh = g.customHeight ?? DW_OBJ_HEIGHT;
    headerBandPbu = Math.max(headerBandPbu, gy + gh + 8);
  }
  for (const t of texts.filter(t => t.band === 'header')) {
    const ty = rowEffY(t.rowId, t.y, rows);
    const th = rowEffH(t.rowId, t.height, rows);
    headerBandPbu = Math.max(headerBandPbu, ty + th + 8);
  }
  for (const r of rows.filter(r => r.band === 'header')) {
    headerBandPbu = Math.max(headerBandPbu, r.y + r.height + 8);
  }

  // Compute detail band height
  let detailBandPbu = DW_OBJ_Y + DW_OBJ_HEIGHT + 8;
  for (const col of validColumns) {
    const cy = rowEffY(col.detailRowId, col.customY ?? DW_OBJ_Y, rows);
    const ch = rowEffH(col.detailRowId, col.customHeight ?? DW_OBJ_HEIGHT, rows);
    detailBandPbu = Math.max(detailBandPbu, cy + ch + 8);
  }
  for (const t of texts.filter(t => t.band === 'detail')) {
    const ty = rowEffY(t.rowId, t.y, rows);
    const th = rowEffH(t.rowId, t.height, rows);
    detailBandPbu = Math.max(detailBandPbu, ty + th + 8);
  }
  for (const r of rows.filter(r => r.band === 'detail')) {
    detailBandPbu = Math.max(detailBandPbu, r.y + r.height + 8);
  }

  // Compute canvas width
  let canvasPbu = 800;
  for (const col of validColumns) {
    canvasPbu = Math.max(canvasPbu, col.x! + col.width!);
  }
  for (const g of groups) {
    const geo = computeGroupGeometry(g, validColumns);
    const gx = g.customX ?? geo?.x ?? 0;
    const gw = g.customWidth ?? geo?.width ?? 0;
    canvasPbu = Math.max(canvasPbu, gx + gw);
  }
  for (const t of texts) {
    canvasPbu = Math.max(canvasPbu, t.x + t.width);
  }
  canvasPbu += 100;

  const headerCssH = headerBandPbu * DW_SCALE_Y * zoom;
  const detailCssH = detailBandPbu * DW_SCALE_Y * zoom;
  const canvasCssW = canvasPbu * DW_SCALE_X * zoom;

  useEffect(() => {
    if (!drag && !resize) return;

    function onMouseMove(e: MouseEvent) {
      if (drag) {
        const dX = e.clientX - drag.startMouseX;
        const dY = e.clientY - drag.startMouseY;
        const newX = Math.max(0, Math.round(drag.startObjX + dX / (DW_SCALE_X * zoom)));
        const newY = Math.max(0, Math.round(drag.startObjY + dY / (DW_SCALE_Y * zoom)));

        switch (drag.kind) {
          case 'column-detail': onColumnMove(drag.id, newX, newY); break;
          case 'column-header': onColumnHeaderMove(drag.id, newX, newY); break;
          case 'group': onGroupMove(drag.id, newX, newY); break;
          case 'text': onTextMove(drag.id, newX, newY); break;
          case 'row': onRowMove(drag.id, newY); break;
        }
      }

      if (resize) {
        if (resize.handle === 'e') {
          const dX = e.clientX - resize.startMouseX;
          const newW = Math.max(DW_MIN_COLUMN_WIDTH, Math.round(resize.startW + dX / (DW_SCALE_X * zoom)));
          switch (resize.kind) {
            case 'column-detail': onColumnResizeW(resize.id, newW); break;
            case 'column-header': onColumnHeaderResizeW(resize.id, newW); break;
            case 'group': onGroupResizeW(resize.id, newW); break;
            case 'text': onTextResizeW(resize.id, newW); break;
          }
          setTooltip({ x: e.clientX + 12, y: e.clientY - 28, text: `${newW} PBU` });
        } else {
          const dY = e.clientY - resize.startMouseY;
          const newH = Math.max(16, Math.round(resize.startH + dY / (DW_SCALE_Y * zoom)));
          switch (resize.kind) {
            case 'column-detail': onColumnResizeH(resize.id, newH); break;
            case 'column-header': onColumnHeaderResizeH(resize.id, newH); break;
            case 'group': onGroupResizeH(resize.id, newH); break;
            case 'text': onTextResizeH(resize.id, newH); break;
            case 'row': onRowResizeH(resize.id, newH); break;
          }
          setTooltip({ x: e.clientX + 12, y: e.clientY - 28, text: `${newH} PBU` });
        }
      }
    }

    function onMouseUp() {
      setDrag(null);
      setResize(null);
      setTooltip(null);
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [drag, resize, zoom,
    onColumnMove, onColumnHeaderMove, onGroupMove, onTextMove,
    onColumnResizeW, onColumnResizeH, onColumnHeaderResizeW, onColumnHeaderResizeH,
    onGroupResizeW, onGroupResizeH, onTextResizeW, onTextResizeH]);

  function startDrag(
    e: React.MouseEvent,
    id: string,
    kind: DragKind,
    objX: number,
    objY: number,
  ) {
    e.preventDefault();
    e.stopPropagation();
    const selType: SelectionType = kind === 'group' ? 'group' : kind === 'text' ? 'text' : kind === 'row' ? 'row' : 'column';
    onObjectSelect(id, selType);
    onMoveStart();
    setDrag({ id, kind, startMouseX: e.clientX, startMouseY: e.clientY, startObjX: objX, startObjY: objY });
  }

  function startResize(
    e: React.MouseEvent,
    id: string,
    kind: ResizeKind,
    handle: 'e' | 's',
    startW: number,
    startH: number,
  ) {
    e.preventDefault();
    e.stopPropagation();
    onResizeStart();
    setResize({ id, kind, handle, startMouseX: e.clientX, startMouseY: e.clientY, startW, startH });
  }

  const isEmpty = validColumns.length === 0 && groups.length === 0 && texts.length === 0 && rows.length === 0;
  if (isEmpty) {
    return (
      <div className="dc-empty">
        <div className="dc-empty-icon">⊞</div>
        <p>Nenhuma coluna definida. Importe uma DataWindow, adicione colunas ou crie um texto.</p>
      </div>
    );
  }

  const isDragging = !!drag;
  const isResizing = !!resize;

  return (
    <>
      <div
        className={`dc-wrap${isDragging ? ' dc-wrap--dragging' : ''}${isResizing ? ' dc-wrap--resizing' : ''}`}
        onClick={e => {
          const t = e.target as HTMLElement;
          if (t.classList.contains('dc-band') || t.classList.contains('dc-wrap') || t.classList.contains('dc-inner')) {
            onDeselect();
          }
        }}
      >
        <div className="dc-container">
          {/* Band labels */}
          <div className="dc-labels">
            <div className="dc-label" style={{ height: headerCssH }}>Header</div>
            <div className="dc-label" style={{ height: detailCssH }}>Detail</div>
          </div>

          {/* Canvas scroll area */}
          <div className="dc-scroll">
            <div className="dc-inner" style={{ width: canvasCssW }}>

              {/* HEADER BAND */}
              <div className="dc-band dc-band--header" style={{ height: headerCssH }}>

                {/* Row guides for header */}
                {rows.filter(r => r.band === 'header').map(r => {
                  const isRowSel = selectedId === r.id && selectedType === 'row';
                  return (
                    <div
                      key={r.id}
                      className={`dc-row-guide${isRowSel ? ' dc-row-guide--selected' : ''}`}
                      style={{ top: r.y * DW_SCALE_Y * zoom, height: r.height * DW_SCALE_Y * zoom }}
                      onMouseDown={e => startDrag(e, r.id, 'row', 0, r.y)}
                      onClick={e => e.stopPropagation()}
                    >
                      <span className="dc-row-guide-label">H {r.y}</span>
                      <div
                        className="dc-row-guide-handle-s"
                        onMouseDown={e => startResize(e, r.id, 'row', 's', 0, r.height)}
                      />
                    </div>
                  );
                })}

                {/* Autonomous header texts */}
                {texts.filter(t => t.band === 'header').map(t => {
                  const isSelected = selectedId === t.id && selectedType === 'text';
                  const ty = rowEffY(t.rowId, t.y, rows);
                  const th = rowEffH(t.rowId, t.height, rows);
                  return (
                    <DwObj
                      key={t.id}
                      x={t.x} y={ty} w={t.width} h={th} zoom={zoom}
                      label={t.text || '(sem texto)'}
                      isSelected={isSelected}
                      align={t.alignment ?? 0}
                      variant="text"
                      onMouseDown={e => startDrag(e, t.id, 'text', t.x, ty)}
                      onResizeE={e => startResize(e, t.id, 'text', 'e', t.width, th)}
                      onResizeS={e => startResize(e, t.id, 'text', 's', t.width, th)}
                    />
                  );
                })}

                {/* Group texts */}
                {groups.map(group => {
                  const geo = computeGroupGeometry(group, validColumns);
                  const gx = group.customX ?? geo?.x;
                  const gw = group.customWidth ?? geo?.width;
                  if (gx === undefined || gw === undefined) return null;
                  const gy = group.customY ?? DW_OBJ_Y;
                  const gh = group.customHeight ?? DW_OBJ_HEIGHT;
                  const isSelected = selectedId === group.id && selectedType === 'group';
                  return (
                    <DwObj
                      key={group.id}
                      x={gx} y={gy} w={gw} h={gh} zoom={zoom}
                      label={group.title || '(sem título)'}
                      isSelected={isSelected}
                      align={group.alignment ?? 2}
                      variant="group"
                      onMouseDown={e => startDrag(e, group.id, 'group', gx, gy)}
                      onResizeE={e => startResize(e, group.id, 'group', 'e', gw, gh)}
                      onResizeS={e => startResize(e, group.id, 'group', 's', gw, gh)}
                    />
                  );
                })}

                {/* Column header texts — Y now independent; skip columns without header */}
                {validColumns.filter(col => col.hasHeader !== false).map(col => {
                  const x = col.headerCustomX ?? col.x!;
                  const w = col.headerCustomWidth ?? col.width!;
                  const y = rowEffY(col.headerRowId, col.headerCustomY ?? defaultHeaderY, rows);
                  const h = rowEffH(col.headerRowId, col.headerCustomHeight ?? DW_OBJ_HEIGHT, rows);
                  const isSelected = selectedId === col.id && selectedType === 'column';
                  return (
                    <DwObj
                      key={col.id}
                      x={x} y={y} w={w} h={h} zoom={zoom}
                      label={col.header || '(sem header)'}
                      isSelected={isSelected}
                      align={col.textAlignment ?? 2}
                      variant="header"
                      onMouseDown={e => startDrag(e, col.id, 'column-header', x, y)}
                      onResizeE={e => startResize(e, col.id, 'column-header', 'e', w, h)}
                      onResizeS={e => startResize(e, col.id, 'column-header', 's', w, h)}
                      onDoubleClickResizeE={() => onColumnResetToAuto(col.id)}
                    />
                  );
                })}
              </div>

              {/* DETAIL BAND */}
              <div className="dc-band dc-band--detail" style={{ height: detailCssH }}>

                {/* Row guides for detail */}
                {rows.filter(r => r.band === 'detail').map(r => {
                  const isRowSel = selectedId === r.id && selectedType === 'row';
                  return (
                    <div
                      key={r.id}
                      className={`dc-row-guide${isRowSel ? ' dc-row-guide--selected' : ''}`}
                      style={{ top: r.y * DW_SCALE_Y * zoom, height: r.height * DW_SCALE_Y * zoom }}
                      onMouseDown={e => startDrag(e, r.id, 'row', 0, r.y)}
                      onClick={e => e.stopPropagation()}
                    >
                      <span className="dc-row-guide-label">D {r.y}</span>
                      <div
                        className="dc-row-guide-handle-s"
                        onMouseDown={e => startResize(e, r.id, 'row', 's', 0, r.height)}
                      />
                    </div>
                  );
                })}

                {/* Autonomous detail texts — visual transparente, sem borda */}
                {texts.filter(t => t.band === 'detail').map(t => {
                  const isSelected = selectedId === t.id && selectedType === 'text';
                  const ty = rowEffY(t.rowId, t.y, rows);
                  const th = rowEffH(t.rowId, t.height, rows);
                  return (
                    <DwObj
                      key={t.id}
                      x={t.x} y={ty} w={t.width} h={th} zoom={zoom}
                      label={t.text || '(sem texto)'}
                      isSelected={isSelected}
                      align={t.alignment ?? 0}
                      variant="text-detail"
                      onMouseDown={e => startDrag(e, t.id, 'text', t.x, ty)}
                      onResizeE={e => startResize(e, t.id, 'text', 'e', t.width, th)}
                      onResizeS={e => startResize(e, t.id, 'text', 's', t.width, th)}
                    />
                  );
                })}

                {/* Column detail objects */}
                {validColumns.map(col => {
                  const x = col.x!;
                  const y = rowEffY(col.detailRowId, col.customY ?? DW_OBJ_Y, rows);
                  const w = col.width!;
                  const h = rowEffH(col.detailRowId, col.customHeight ?? DW_OBJ_HEIGHT, rows);
                  const isSelected = selectedId === col.id && selectedType === 'column';
                  return (
                    <DwObj
                      key={col.id}
                      x={x} y={y} w={w} h={h} zoom={zoom}
                      label={placeholder(col)}
                      isSelected={isSelected}
                      align={col.columnAlignment ?? 0}
                      variant="detail"
                      onMouseDown={e => startDrag(e, col.id, 'column-detail', x, y)}
                      onResizeE={e => startResize(e, col.id, 'column-detail', 'e', w, h)}
                      onResizeS={e => startResize(e, col.id, 'column-detail', 's', w, h)}
                      onDoubleClickResizeE={() => onColumnResetToAuto(col.id)}
                    />
                  );
                })}
              </div>

            </div>
          </div>
        </div>
      </div>

      {tooltip && (
        <div
          className="dc-tooltip"
          style={{ position: 'fixed', left: tooltip.x, top: tooltip.y, pointerEvents: 'none' }}
        >
          {tooltip.text}
        </div>
      )}
    </>
  );
}

// ── DwObj ──────────────────────────────────────────────────────────────────

interface DwObjProps {
  x: number; y: number; w: number; h: number;
  zoom: number;
  label: string;
  isSelected: boolean;
  align: number;
  variant: 'header' | 'detail' | 'group' | 'text' | 'text-detail';
  onMouseDown: (e: React.MouseEvent) => void;
  onResizeE?: (e: React.MouseEvent) => void;
  onResizeS?: (e: React.MouseEvent) => void;
  onDoubleClickResizeE?: () => void;
}

function DwObj({ x, y, w, h, zoom, label, isSelected, align, variant, onMouseDown, onResizeE, onResizeS, onDoubleClickResizeE }: DwObjProps) {
  const cssX = x * DW_SCALE_X * zoom;
  const cssY = y * DW_SCALE_Y * zoom;
  const cssW = w * DW_SCALE_X * zoom;
  const cssH = h * DW_SCALE_Y * zoom;

  return (
    <div
      className={[
        'dc-obj',
        `dc-obj--${variant}`,
        isSelected ? 'dc-obj--selected' : '',
      ].filter(Boolean).join(' ')}
      style={{ left: cssX, top: cssY, width: cssW, height: cssH, justifyContent: alignToJustify(align) }}
      onMouseDown={onMouseDown}
      title={label}
    >
      <span className="dc-obj-label">{label}</span>

      {onResizeE && (
        <div
          className="dc-handle dc-handle--e"
          onMouseDown={e => { e.stopPropagation(); onResizeE(e); }}
          onDoubleClick={e => { e.stopPropagation(); onDoubleClickResizeE?.(); }}
        />
      )}

      {isSelected && onResizeS && (
        <div
          className="dc-handle dc-handle--s"
          onMouseDown={e => { e.stopPropagation(); onResizeS(e); }}
        />
      )}
    </div>
  );
}
