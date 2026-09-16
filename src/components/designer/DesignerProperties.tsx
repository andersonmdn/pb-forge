import { useState, useEffect } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, SelectionType, PBAlignment, PropertyOverrides } from '../../types';
import { computeGroupGeometry, DW_OBJ_Y, DW_OBJ_HEIGHT, DW_HEADER_Y_WITH_GROUP } from '../../lib/dw-coords';
import { resolveEffective, COLUMN_SYSTEM_DEFAULTS, TEXT_SYSTEM_DEFAULTS } from '../../domain/effective-properties';
import type { DWObject, StandardRegistry } from '../../domain/effective-properties';
import { resolveStandard } from '../../domain/standards-registry';
import ConfirmDialog from '../ConfirmDialog';

const REGISTRY: StandardRegistry = {
  resolve(id, version) {
    try { return resolveStandard(id, version); } catch { return undefined; }
  },
};

function columnAsDWObject(col: Column): DWObject {
  const overrides: PropertyOverrides = {};
  if (col.columnAlignment !== undefined) overrides['detail.alignment'] = col.columnAlignment;
  if (col.textAlignment !== undefined) overrides['header.alignment'] = col.textAlignment;
  return { overrides: Object.keys(overrides).length ? overrides : undefined };
}

function textAsDWObject(text: DWText): DWObject {
  const overrides: PropertyOverrides = {};
  if (text.alignment !== undefined) overrides['alignment'] = text.alignment;
  return { overrides: Object.keys(overrides).length ? overrides : undefined };
}

const ALIGN_OPTIONS: { value: PBAlignment; label: string }[] = [
  { value: 0, label: 'Esquerda' },
  { value: 2, label: 'Centro' },
  { value: 1, label: 'Direita' },
  { value: 3, label: 'Justificado' },
];

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  texts: DWText[];
  rows: DesignerRow[];
  selectedId: string | null;
  selectedType: SelectionType | null;
  onColumnChangeById: (id: string, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) => void;
  onColumnAlignmentChange: (colId: string, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) => void;
  onColumnSetWidth: (colId: string, width: number) => void;
  onColumnResetToAuto: (colId: string) => void;
  onColumnSetXY: (colId: string, newX: number, newY: number) => void;
  onColumnSetHeight: (colId: string, newH: number) => void;
  onColumnSetHeaderGeometry: (colId: string, changes: {
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
  }) => void;
  onColumnAddHeader: (colId: string) => void;
  onColumnRemoveHeader: (colId: string) => void;
  onColumnDelete: (colId: string) => void;
  onGroupUpdate: (id: string, changes: Partial<Pick<ColumnGroup, 'title' | 'columnIds' | 'alignment'>>) => void;
  onGroupDelete: (id: string) => void;
  onGroupSetGeometry: (groupId: string, changes: { customX?: number; customY?: number; customWidth?: number; customHeight?: number }) => void;
  onTextChange: (textId: string, field: 'text' | 'name', value: string) => void;
  onTextAlignmentChange: (textId: string, value: PBAlignment) => void;
  onTextSetGeometry: (textId: string, changes: Partial<Pick<DWText, 'x' | 'y' | 'width' | 'height'>>) => void;
  onTextDelete: (textId: string) => void;
  onColumnClearAlignment: (colId: string, field: 'textAlignment' | 'columnAlignment') => void;
  onRowUpdate: (rowId: string, changes: { y?: number; height?: number }) => void;
  onRowDelete: (rowId: string) => void;
  onColumnSetDetailRow: (colId: string, rowId: string | undefined) => void;
  onColumnSetHeaderRow: (colId: string, rowId: string | undefined) => void;
  onTextSetRow: (textId: string, rowId: string | undefined) => void;
}

export default function DesignerProperties({
  columns, groups, texts, rows, selectedId, selectedType,
  onColumnChangeById, onColumnAlignmentChange, onColumnSetWidth, onColumnResetToAuto,
  onColumnSetXY, onColumnSetHeight, onColumnSetHeaderGeometry,
  onColumnAddHeader, onColumnRemoveHeader, onColumnDelete,
  onGroupUpdate, onGroupDelete, onGroupSetGeometry,
  onTextChange, onTextAlignmentChange, onTextSetGeometry, onTextDelete,
  onRowUpdate, onRowDelete, onColumnSetDetailRow, onColumnSetHeaderRow, onTextSetRow,
  onColumnClearAlignment,
}: Props) {
  const selectedColumn = selectedType === 'column' ? (columns.find(c => c.id === selectedId) ?? null) : null;
  const selectedGroup = selectedType === 'group' ? (groups.find(g => g.id === selectedId) ?? null) : null;
  const selectedText = selectedType === 'text' ? (texts.find(t => t.id === selectedId) ?? null) : null;
  const selectedRow = selectedType === 'row' ? (rows.find(r => r.id === selectedId) ?? null) : null;

  const hasGroups = groups.length > 0;
  const defaultHeaderY = hasGroups ? DW_HEADER_Y_WITH_GROUP : DW_OBJ_Y;

  // Detail geometry drafts
  const [widthDraft, setWidthDraft] = useState('');
  const [xDraft, setXDraft] = useState('');
  const [yDraft, setYDraft] = useState('');
  const [hDraft, setHDraft] = useState('');

  // Header text geometry drafts
  const [hdrXDraft, setHdrXDraft] = useState('');
  const [hdrYDraft, setHdrYDraft] = useState('');
  const [hdrWDraft, setHdrWDraft] = useState('');
  const [hdrHDraft, setHdrHDraft] = useState('');

  // Row geometry drafts
  const [rowYDraft, setRowYDraft] = useState('');
  const [rowHDraft, setRowHDraft] = useState('');

  // Header geometry sub-section visibility; auto-expands when column has custom header geometry
  const [headerGeoExpanded, setHeaderGeoExpanded] = useState(false);

  // Delete confirmation
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);
  const [confirmMessage, setConfirmMessage] = useState('');

  function showConfirm(message: string, action: () => void) {
    setConfirmMessage(message);
    setConfirmAction(() => action);
  }

  useEffect(() => {
    if (selectedColumn) {
      setWidthDraft(String(selectedColumn.customWidth ?? selectedColumn.width ?? ''));
      setXDraft(String(selectedColumn.x ?? ''));
      setYDraft(String(selectedColumn.customY ?? DW_OBJ_Y));
      setHDraft(String(selectedColumn.customHeight ?? DW_OBJ_HEIGHT));
      setHdrXDraft(String(selectedColumn.headerCustomX ?? selectedColumn.x ?? ''));
      setHdrYDraft(String(selectedColumn.headerCustomY ?? defaultHeaderY));
      setHdrWDraft(String(selectedColumn.headerCustomWidth ?? selectedColumn.width ?? ''));
      setHdrHDraft(String(selectedColumn.headerCustomHeight ?? DW_OBJ_HEIGHT));
    }
  }, [
    selectedColumn?.id,
    selectedColumn?.customWidth, selectedColumn?.width, selectedColumn?.x,
    selectedColumn?.customY, selectedColumn?.customHeight,
    selectedColumn?.headerCustomX, selectedColumn?.headerCustomY,
    selectedColumn?.headerCustomWidth, selectedColumn?.headerCustomHeight,
    defaultHeaderY,
  ]);

  // Expand header geometry sub-section when the selected column already has custom header geometry
  useEffect(() => {
    if (selectedColumn) {
      const hasCustom =
        selectedColumn.headerCustomX !== undefined ||
        selectedColumn.headerCustomY !== undefined ||
        selectedColumn.headerCustomWidth !== undefined ||
        selectedColumn.headerCustomHeight !== undefined;
      setHeaderGeoExpanded(hasCustom);
    }
  }, [selectedColumn?.id]);

  useEffect(() => {
    if (selectedGroup) {
      const geo = computeGroupGeometry(selectedGroup, columns);
      setXDraft(String(selectedGroup.customX ?? geo?.x ?? ''));
      setYDraft(String(selectedGroup.customY ?? DW_OBJ_Y));
      setWidthDraft(String(selectedGroup.customWidth ?? geo?.width ?? ''));
      setHDraft(String(selectedGroup.customHeight ?? DW_OBJ_HEIGHT));
    }
  }, [selectedGroup?.id, selectedGroup?.customX, selectedGroup?.customY, selectedGroup?.customWidth, selectedGroup?.customHeight, columns]);

  useEffect(() => {
    if (selectedText) {
      setXDraft(String(selectedText.x));
      setYDraft(String(selectedText.y));
      setWidthDraft(String(selectedText.width));
      setHDraft(String(selectedText.height));
    }
  }, [selectedText?.id, selectedText?.x, selectedText?.y, selectedText?.width, selectedText?.height]);

  useEffect(() => {
    if (selectedRow) {
      setRowYDraft(String(selectedRow.y));
      setRowHDraft(String(selectedRow.height));
    }
  }, [selectedRow?.id, selectedRow?.y, selectedRow?.height]);

  // Row geometry commits (at component scope to avoid conditional function definitions)
  function commitRowY() {
    if (!selectedRow) return;
    const n = parseInt(rowYDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onRowUpdate(selectedRow.id, { y: n });
    } else {
      setRowYDraft(String(selectedRow.y));
    }
  }
  function commitRowH() {
    if (!selectedRow) return;
    const n = parseInt(rowHDraft, 10);
    if (!isNaN(n) && n >= 16) {
      onRowUpdate(selectedRow.id, { height: n });
    } else {
      setRowHDraft(String(selectedRow.height));
    }
  }

  // Column detail commits
  function commitColumnX() {
    if (!selectedColumn) return;
    const n = parseInt(xDraft, 10);
    const currentY = selectedColumn.customY ?? DW_OBJ_Y;
    if (!isNaN(n) && n >= 0 && n !== selectedColumn.x) {
      onColumnSetXY(selectedColumn.id, n, currentY);
    } else {
      setXDraft(String(selectedColumn.x ?? ''));
    }
  }

  function commitColumnY() {
    if (!selectedColumn) return;
    const n = parseInt(yDraft, 10);
    const currentX = selectedColumn.x ?? 0;
    if (!isNaN(n) && n >= 0) {
      onColumnSetXY(selectedColumn.id, currentX, n);
    } else {
      setYDraft(String(selectedColumn.customY ?? DW_OBJ_Y));
    }
  }

  function commitColumnW() {
    if (!selectedColumn) return;
    const n = parseInt(widthDraft, 10);
    const current = selectedColumn.customWidth ?? selectedColumn.width ?? 0;
    if (!isNaN(n) && n >= 47 && n !== current) {
      onColumnSetWidth(selectedColumn.id, n);
    } else {
      setWidthDraft(String(selectedColumn.customWidth ?? selectedColumn.width ?? ''));
    }
  }

  function commitColumnH() {
    if (!selectedColumn) return;
    const n = parseInt(hDraft, 10);
    if (!isNaN(n) && n >= 16) {
      onColumnSetHeight(selectedColumn.id, n);
    } else {
      setHDraft(String(selectedColumn.customHeight ?? DW_OBJ_HEIGHT));
    }
  }

  // Column header text commits
  function commitHdrX() {
    if (!selectedColumn) return;
    const n = parseInt(hdrXDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onColumnSetHeaderGeometry(selectedColumn.id, { headerCustomX: n });
    } else {
      setHdrXDraft(String(selectedColumn.headerCustomX ?? selectedColumn.x ?? ''));
    }
  }

  function commitHdrY() {
    if (!selectedColumn) return;
    const n = parseInt(hdrYDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onColumnSetHeaderGeometry(selectedColumn.id, { headerCustomY: n });
    } else {
      setHdrYDraft(String(selectedColumn.headerCustomY ?? defaultHeaderY));
    }
  }

  function commitHdrW() {
    if (!selectedColumn) return;
    const n = parseInt(hdrWDraft, 10);
    if (!isNaN(n) && n >= 47) {
      onColumnSetHeaderGeometry(selectedColumn.id, { headerCustomWidth: n });
    } else {
      setHdrWDraft(String(selectedColumn.headerCustomWidth ?? selectedColumn.width ?? ''));
    }
  }

  function commitHdrH() {
    if (!selectedColumn) return;
    const n = parseInt(hdrHDraft, 10);
    if (!isNaN(n) && n >= 16) {
      onColumnSetHeaderGeometry(selectedColumn.id, { headerCustomHeight: n });
    } else {
      setHdrHDraft(String(selectedColumn.headerCustomHeight ?? DW_OBJ_HEIGHT));
    }
  }

  // Group commits
  function commitGroupX() {
    if (!selectedGroup) return;
    const n = parseInt(xDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onGroupSetGeometry(selectedGroup.id, { customX: n });
    } else {
      const geo = computeGroupGeometry(selectedGroup, columns);
      setXDraft(String(selectedGroup.customX ?? geo?.x ?? ''));
    }
  }

  function commitGroupY() {
    if (!selectedGroup) return;
    const n = parseInt(yDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onGroupSetGeometry(selectedGroup.id, { customY: n });
    } else {
      setYDraft(String(selectedGroup.customY ?? DW_OBJ_Y));
    }
  }

  function commitGroupW() {
    if (!selectedGroup) return;
    const n = parseInt(widthDraft, 10);
    if (!isNaN(n) && n >= 47) {
      onGroupSetGeometry(selectedGroup.id, { customWidth: n });
    } else {
      const geo = computeGroupGeometry(selectedGroup, columns);
      setWidthDraft(String(selectedGroup.customWidth ?? geo?.width ?? ''));
    }
  }

  function commitGroupH() {
    if (!selectedGroup) return;
    const n = parseInt(hDraft, 10);
    if (!isNaN(n) && n >= 16) {
      onGroupSetGeometry(selectedGroup.id, { customHeight: n });
    } else {
      setHDraft(String(selectedGroup.customHeight ?? DW_OBJ_HEIGHT));
    }
  }

  // Text commits
  function commitTextX() {
    if (!selectedText) return;
    const n = parseInt(xDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onTextSetGeometry(selectedText.id, { x: n });
    } else {
      setXDraft(String(selectedText.x));
    }
  }

  function commitTextY() {
    if (!selectedText) return;
    const n = parseInt(yDraft, 10);
    if (!isNaN(n) && n >= 0) {
      onTextSetGeometry(selectedText.id, { y: n });
    } else {
      setYDraft(String(selectedText.y));
    }
  }

  function commitTextW() {
    if (!selectedText) return;
    const n = parseInt(widthDraft, 10);
    if (!isNaN(n) && n >= 47) {
      onTextSetGeometry(selectedText.id, { width: n });
    } else {
      setWidthDraft(String(selectedText.width));
    }
  }

  function commitTextH() {
    if (!selectedText) return;
    const n = parseInt(hDraft, 10);
    if (!isNaN(n) && n >= 16) {
      onTextSetGeometry(selectedText.id, { height: n });
    } else {
      setHDraft(String(selectedText.height));
    }
  }

  function onEnter(e: React.KeyboardEvent, commit: () => void) {
    if (e.key === 'Enter') { commit(); (e.target as HTMLInputElement).blur(); }
    if (e.key === 'Escape') (e.target as HTMLInputElement).blur();
  }

  const confirmDialog = (
    <ConfirmDialog
      open={confirmAction !== null}
      message={confirmMessage}
      confirmLabel="Excluir"
      cancelLabel="Cancelar"
      onConfirm={() => { confirmAction?.(); setConfirmAction(null); }}
      onCancel={() => setConfirmAction(null)}
    />
  );

  if (!selectedId || (!selectedColumn && !selectedGroup && !selectedText && !selectedRow)) {
    return (
      <div className="designer-properties">
        <div className="designer-properties-header">Propriedades</div>
        <div className="designer-properties-body">
          <p className="designer-prop-empty">Selecione um objeto no canvas ou na lista.</p>
        </div>
      </div>
    );
  }

  // ── Text panel ──────────────────────────────────────────────────────────────
  if (selectedText) {
    const textAlignEff = resolveEffective<PBAlignment>(
      textAsDWObject(selectedText), 'alignment', REGISTRY, TEXT_SYSTEM_DEFAULTS,
    );
    return (
      <>
        <div className="designer-properties">
          <div className="designer-properties-header">Propriedades</div>
          <div className="designer-properties-body">
            <span className="designer-prop-type-badge designer-prop-type-badge--text">Texto</span>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Texto</label>
              <input
                className="designer-prop-input"
                value={selectedText.text}
                onChange={e => onTextChange(selectedText.id, 'text', e.target.value)}
              />
            </div>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Nome</label>
              <input
                className="designer-prop-input"
                value={selectedText.name}
                onChange={e => onTextChange(selectedText.id, 'name', e.target.value)}
              />
            </div>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Banda</label>
              <input
                className="designer-prop-input"
                value={selectedText.band === 'header' ? 'Header' : 'Detail'}
                readOnly
              />
            </div>

            <div className="designer-prop-divider" />
            <div className="designer-prop-section-label">Geometria (PBU)</div>

            <div className="designer-prop-row">
              <div className="designer-prop-group">
                <label className="designer-prop-label">X</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={0}
                  value={xDraft}
                  onChange={e => setXDraft(e.target.value)}
                  onBlur={commitTextX}
                  onKeyDown={e => onEnter(e, commitTextX)}
                />
              </div>
              <div className="designer-prop-group">
                <label className="designer-prop-label">Y</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={0}
                  value={yDraft}
                  onChange={e => setYDraft(e.target.value)}
                  onBlur={commitTextY}
                  onKeyDown={e => onEnter(e, commitTextY)}
                />
              </div>
            </div>

            <div className="designer-prop-row">
              <div className="designer-prop-group">
                <label className="designer-prop-label">Largura</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={47}
                  value={widthDraft}
                  onChange={e => setWidthDraft(e.target.value)}
                  onBlur={commitTextW}
                  onKeyDown={e => onEnter(e, commitTextW)}
                />
              </div>
              <div className="designer-prop-group">
                <label className="designer-prop-label">Altura</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={16}
                  value={hDraft}
                  onChange={e => setHDraft(e.target.value)}
                  onBlur={commitTextH}
                  onKeyDown={e => onEnter(e, commitTextH)}
                />
              </div>
            </div>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Alinhamento</label>
              <select
                className="designer-prop-select"
                value={textAlignEff.value}
                onChange={e => onTextAlignmentChange(selectedText.id, Number(e.target.value) as PBAlignment)}
              >
                {ALIGN_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {textAlignEff.source === 'standard' && (
                <span className="designer-prop-derived" title={`Padrão: ${textAlignEff.standardId}`}>herdado</span>
              )}
            </div>

            <div className="designer-prop-divider" />

            <div className="designer-prop-group">
              <label className="designer-prop-label">Linha</label>
              <select
                className="designer-prop-select"
                value={selectedText.rowId ?? ''}
                onChange={e => onTextSetRow(selectedText.id, e.target.value || undefined)}
              >
                <option value="">Livre</option>
                {rows.filter(r => r.band === selectedText.band).map(r => (
                  <option key={r.id} value={r.id}>Linha Y={r.y}</option>
                ))}
              </select>
            </div>

            <div className="designer-prop-divider" />

            <button
              className="btn btn-secondary"
              style={{ fontSize: 12, padding: '5px 10px' }}
              onClick={() => showConfirm('Excluir este texto?', () => onTextDelete(selectedText.id))}
            >
              Excluir texto
            </button>
          </div>
        </div>
        {confirmDialog}
      </>
    );
  }

  // ── Row panel ───────────────────────────────────────────────────────────────
  if (selectedRow) {
    return (
      <>
        <div className="designer-properties">
          <div className="designer-properties-header">Propriedades</div>
          <div className="designer-properties-body">
            <span className="designer-prop-type-badge designer-prop-type-badge--row">Linha</span>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Banda</label>
              <input
                className="designer-prop-input"
                value={selectedRow.band === 'header' ? 'Header' : 'Detail'}
                readOnly
              />
            </div>

            <div className="designer-prop-divider" />
            <div className="designer-prop-section-label">Geometria (PBU)</div>

            <div className="designer-prop-row">
              <div className="designer-prop-group">
                <label className="designer-prop-label">Y</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={0}
                  value={rowYDraft}
                  onChange={e => setRowYDraft(e.target.value)}
                  onBlur={commitRowY}
                  onKeyDown={e => onEnter(e, commitRowY)}
                />
              </div>
              <div className="designer-prop-group">
                <label className="designer-prop-label">Altura</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={16}
                  value={rowHDraft}
                  onChange={e => setRowHDraft(e.target.value)}
                  onBlur={commitRowH}
                  onKeyDown={e => onEnter(e, commitRowH)}
                />
              </div>
            </div>

            <div className="designer-prop-divider" />

            <button
              className="btn btn-secondary"
              style={{ fontSize: 12, padding: '5px 10px' }}
              onClick={() => showConfirm('Excluir esta linha?', () => onRowDelete(selectedRow.id))}
            >
              Excluir linha
            </button>
          </div>
        </div>
        {confirmDialog}
      </>
    );
  }

  // ── Group panel ─────────────────────────────────────────────────────────────
  if (selectedGroup) {
    const geo = computeGroupGeometry(selectedGroup, columns);
    const members = selectedGroup.columnIds
      .map(id => columns.find(c => c.id === id))
      .filter((c): c is Column => !!c);

    return (
      <>
        <div className="designer-properties">
          <div className="designer-properties-header">Propriedades</div>
          <div className="designer-properties-body">
            <span className="designer-prop-type-badge designer-prop-type-badge--group">Grupo</span>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Título</label>
              <input
                className="designer-prop-input"
                value={selectedGroup.title}
                onChange={e => onGroupUpdate(selectedGroup.id, { title: e.target.value })}
              />
            </div>

            <div className="designer-prop-group">
              <label className="designer-prop-label">Alinhamento</label>
              <select
                className="designer-prop-select"
                value={selectedGroup.alignment ?? 2}
                onChange={e => onGroupUpdate(selectedGroup.id, { alignment: Number(e.target.value) as PBAlignment })}
              >
                {ALIGN_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div className="designer-prop-divider" />
            <div className="designer-prop-section-label">Geometria (PBU)</div>

            <div className="designer-prop-row">
              <div className="designer-prop-group">
                <label className="designer-prop-label">X</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={0}
                  value={xDraft}
                  onChange={e => setXDraft(e.target.value)}
                  onBlur={commitGroupX}
                  onKeyDown={e => onEnter(e, commitGroupX)}
                />
                {selectedGroup.customX === undefined && geo && (
                  <span className="designer-prop-derived">derivado</span>
                )}
              </div>
              <div className="designer-prop-group">
                <label className="designer-prop-label">Y</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={0}
                  value={yDraft}
                  onChange={e => setYDraft(e.target.value)}
                  onBlur={commitGroupY}
                  onKeyDown={e => onEnter(e, commitGroupY)}
                />
              </div>
            </div>

            <div className="designer-prop-row">
              <div className="designer-prop-group">
                <label className="designer-prop-label">Largura</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={47}
                  value={widthDraft}
                  onChange={e => setWidthDraft(e.target.value)}
                  onBlur={commitGroupW}
                  onKeyDown={e => onEnter(e, commitGroupW)}
                />
                {selectedGroup.customWidth === undefined && geo && (
                  <span className="designer-prop-derived">derivado</span>
                )}
              </div>
              <div className="designer-prop-group">
                <label className="designer-prop-label">Altura</label>
                <input
                  className="designer-prop-input"
                  type="number"
                  min={16}
                  value={hDraft}
                  onChange={e => setHDraft(e.target.value)}
                  onBlur={commitGroupH}
                  onKeyDown={e => onEnter(e, commitGroupH)}
                />
              </div>
            </div>

            <div className="designer-prop-divider" />

            <div className="designer-prop-group">
              <label className="designer-prop-label">Colunas ({members.length})</label>
              <div className="designer-prop-members">
                {members.map(c => (
                  <div key={c.id} className="designer-prop-member" title={c.header}>{c.name}</div>
                ))}
                {members.length === 0 && (
                  <div className="designer-prop-member" style={{ opacity: 0.5 }}>(sem colunas)</div>
                )}
              </div>
            </div>

            <div className="designer-prop-divider" />

            <button
              className="btn btn-secondary"
              style={{ fontSize: 12, padding: '5px 10px' }}
              onClick={() => showConfirm('Excluir este grupo?', () => onGroupDelete(selectedGroup.id))}
            >
              Excluir grupo
            </button>
          </div>
        </div>
        {confirmDialog}
      </>
    );
  }

  // ── Column panel ────────────────────────────────────────────────────────────
  const col = selectedColumn!;
  const colDWObj = columnAsDWObject(col);
  const detailAlignEff = resolveEffective<PBAlignment>(colDWObj, 'detail.alignment', REGISTRY, COLUMN_SYSTEM_DEFAULTS);
  const headerAlignEff = resolveEffective<PBAlignment>(colDWObj, 'header.alignment', REGISTRY, COLUMN_SYSTEM_DEFAULTS);
  const isCustom = col.widthMode === 'custom';
  const hasHdrCustom = col.headerCustomX !== undefined || col.headerCustomY !== undefined
    || col.headerCustomWidth !== undefined || col.headerCustomHeight !== undefined;

  return (
    <>
      <div className="designer-properties">
        <div className="designer-properties-header">Propriedades</div>
        <div className="designer-properties-body">
          <span className="designer-prop-type-badge designer-prop-type-badge--column">Coluna</span>

          <div className="designer-prop-group">
            <label className="designer-prop-label">Nome</label>
            <input
              className="designer-prop-input"
              value={col.name}
              onChange={e => onColumnChangeById(col.id, 'name', e.target.value)}
            />
          </div>

          {col.hasHeader !== false && (
            <div className="designer-prop-group">
              <label className="designer-prop-label">Cabeçalho</label>
              <input
                className="designer-prop-input"
                value={col.header}
                onChange={e => onColumnChangeById(col.id, 'header', e.target.value)}
              />
            </div>
          )}

          <div className="designer-prop-group">
            <label className="designer-prop-label">MÁX</label>
            <input
              className="designer-prop-input"
              value={col.maxChars}
              onChange={e => onColumnChangeById(col.id, 'maxChars', e.target.value)}
              placeholder="(auto)"
            />
          </div>

          <div className="designer-prop-divider" />
          <div className="designer-prop-section-label">Detalhe (PBU)</div>

          <div className="designer-prop-row">
            <div className="designer-prop-group">
              <label className="designer-prop-label">X</label>
              <input
                className="designer-prop-input"
                type="number"
                min={0}
                value={xDraft}
                onChange={e => setXDraft(e.target.value)}
                onBlur={commitColumnX}
                onKeyDown={e => onEnter(e, commitColumnX)}
              />
            </div>
            <div className="designer-prop-group">
              <label className="designer-prop-label">Y</label>
              <input
                className="designer-prop-input"
                type="number"
                min={0}
                value={yDraft}
                onChange={e => setYDraft(e.target.value)}
                onBlur={commitColumnY}
                onKeyDown={e => onEnter(e, commitColumnY)}
              />
            </div>
          </div>

          <div className="designer-prop-row">
            <div className="designer-prop-group">
              <label className="designer-prop-label">Largura</label>
              <div className="designer-prop-width-row">
                <input
                  className="designer-prop-input"
                  type="number"
                  min={47}
                  value={widthDraft}
                  onChange={e => setWidthDraft(e.target.value)}
                  onBlur={commitColumnW}
                  onKeyDown={e => onEnter(e, commitColumnW)}
                />
                <span
                  className={`designer-prop-mode-badge designer-prop-mode-badge--${isCustom ? 'custom' : 'auto'}`}
                  title={isCustom ? 'Largura personalizada — clique duplo no handle para voltar ao automático' : 'Largura calculada automaticamente'}
                >
                  {isCustom ? 'Custom' : 'Auto'}
                </span>
              </div>
              {isCustom && (
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: 11, padding: '3px 8px', marginTop: 4 }}
                  onClick={() => onColumnResetToAuto(col.id)}
                >
                  Voltar ao Auto
                </button>
              )}
            </div>
            <div className="designer-prop-group">
              <label className="designer-prop-label">Altura</label>
              <input
                className="designer-prop-input"
                type="number"
                min={16}
                value={hDraft}
                onChange={e => setHDraft(e.target.value)}
                onBlur={commitColumnH}
                onKeyDown={e => onEnter(e, commitColumnH)}
              />
            </div>
          </div>

          <div className="designer-prop-group">
            <label className="designer-prop-label">Alin. Detalhe</label>
            <select
              className="designer-prop-select"
              value={detailAlignEff.value}
              onChange={e => onColumnAlignmentChange(col.id, 'columnAlignment', Number(e.target.value) as PBAlignment)}
            >
              {ALIGN_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            {detailAlignEff.source === 'override' && (
              <span className="designer-prop-source">
                customizado
                <button className="designer-prop-source-reset" title="Restaurar ao padrão" onClick={() => onColumnClearAlignment(col.id, 'columnAlignment')}>↩</button>
              </span>
            )}
            {detailAlignEff.source === 'standard' && (
              <span className="designer-prop-derived" title={`Padrão: ${detailAlignEff.standardId}`}>herdado</span>
            )}
          </div>

          <div className="designer-prop-group">
            <label className="designer-prop-label">Linha do Detalhe</label>
            <select
              className="designer-prop-select"
              value={col.detailRowId ?? ''}
              onChange={e => onColumnSetDetailRow(col.id, e.target.value || undefined)}
            >
              <option value="">Livre</option>
              {rows.filter(r => r.band === 'detail').map(r => (
                <option key={r.id} value={r.id}>Linha Y={r.y}</option>
              ))}
            </select>
          </div>

          <div className="designer-prop-divider" />
          <div className="designer-prop-section-label">Texto do Cabeçalho</div>

          {col.hasHeader === false ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <p className="designer-prop-empty" style={{ margin: 0 }}>Esta coluna não possui cabeçalho.</p>
              <button
                className="btn btn-secondary"
                style={{ fontSize: 11, padding: '3px 8px' }}
                onClick={() => onColumnAddHeader(col.id)}
              >
                Adicionar Cabeçalho
              </button>
            </div>
          ) : (
            <>
              <div className="designer-prop-group">
                <label className="designer-prop-label">Alinhamento</label>
                <select
                  className="designer-prop-select"
                  value={headerAlignEff.value}
                  onChange={e => onColumnAlignmentChange(col.id, 'textAlignment', Number(e.target.value) as PBAlignment)}
                >
                  {ALIGN_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                {headerAlignEff.source === 'override' && (
                  <span className="designer-prop-source">
                    customizado
                    <button className="designer-prop-source-reset" title="Restaurar ao padrão" onClick={() => onColumnClearAlignment(col.id, 'textAlignment')}>↩</button>
                  </span>
                )}
                {headerAlignEff.source === 'standard' && (
                  <span className="designer-prop-derived" title={`Padrão: ${headerAlignEff.standardId}`}>herdado</span>
                )}
              </div>

              <div className="designer-prop-group">
                <label className="designer-prop-label">Linha do Cabeçalho</label>
                <select
                  className="designer-prop-select"
                  value={col.headerRowId ?? ''}
                  onChange={e => onColumnSetHeaderRow(col.id, e.target.value || undefined)}
                >
                  <option value="">Livre</option>
                  {rows.filter(r => r.band === 'header').map(r => (
                    <option key={r.id} value={r.id}>Linha Y={r.y}</option>
                  ))}
                </select>
              </div>

              <button
                className="designer-prop-geo-toggle"
                onClick={() => setHeaderGeoExpanded(v => !v)}
                aria-expanded={headerGeoExpanded}
              >
                <span>Geometria (PBU)</span>
                <span className={`designer-prop-geo-toggle-icon${headerGeoExpanded ? ' designer-prop-geo-toggle-icon--open' : ''}`}>▸</span>
              </button>

              {headerGeoExpanded && (
                <>
                  <div className="designer-prop-row">
                    <div className="designer-prop-group">
                      <label className="designer-prop-label">X</label>
                      <input
                        className="designer-prop-input"
                        type="number"
                        min={0}
                        value={hdrXDraft}
                        onChange={e => setHdrXDraft(e.target.value)}
                        onBlur={commitHdrX}
                        onKeyDown={e => onEnter(e, commitHdrX)}
                      />
                      {col.headerCustomX === undefined && (
                        <span className="designer-prop-derived">herdado</span>
                      )}
                    </div>
                    <div className="designer-prop-group">
                      <label className="designer-prop-label">Y</label>
                      <input
                        className="designer-prop-input"
                        type="number"
                        min={0}
                        value={hdrYDraft}
                        onChange={e => setHdrYDraft(e.target.value)}
                        onBlur={commitHdrY}
                        onKeyDown={e => onEnter(e, commitHdrY)}
                      />
                      {col.headerCustomY === undefined && (
                        <span className="designer-prop-derived">padrão</span>
                      )}
                    </div>
                  </div>

                  <div className="designer-prop-row">
                    <div className="designer-prop-group">
                      <label className="designer-prop-label">Largura</label>
                      <input
                        className="designer-prop-input"
                        type="number"
                        min={47}
                        value={hdrWDraft}
                        onChange={e => setHdrWDraft(e.target.value)}
                        onBlur={commitHdrW}
                        onKeyDown={e => onEnter(e, commitHdrW)}
                      />
                      {col.headerCustomWidth === undefined && (
                        <span className="designer-prop-derived">herdado</span>
                      )}
                    </div>
                    <div className="designer-prop-group">
                      <label className="designer-prop-label">Altura</label>
                      <input
                        className="designer-prop-input"
                        type="number"
                        min={16}
                        value={hdrHDraft}
                        onChange={e => setHdrHDraft(e.target.value)}
                        onBlur={commitHdrH}
                        onKeyDown={e => onEnter(e, commitHdrH)}
                      />
                      {col.headerCustomHeight === undefined && (
                        <span className="designer-prop-derived">padrão</span>
                      )}
                    </div>
                  </div>

                  {hasHdrCustom && (
                    <button
                      className="btn btn-secondary"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                      onClick={() => onColumnSetHeaderGeometry(col.id, {
                        headerCustomX: undefined,
                        headerCustomY: undefined,
                        headerCustomWidth: undefined,
                        headerCustomHeight: undefined,
                      })}
                    >
                      Resetar Cabeçalho
                    </button>
                  )}
                </>
              )}

              <button
                className="btn btn-secondary"
                style={{ fontSize: 11, padding: '3px 8px' }}
                onClick={() => onColumnRemoveHeader(col.id)}
              >
                Remover Cabeçalho
              </button>
            </>
          )}

          <div className="designer-prop-divider" />

          <div className="designer-prop-group">
            <label className="designer-prop-label">Valor Mock</label>
            <input
              className="designer-prop-input"
              value={col.mockValue ?? ''}
              onChange={e => onColumnChangeById(col.id, 'mockValue', e.target.value)}
              placeholder="(gerado automaticamente)"
            />
          </div>

          <div className="designer-prop-divider" />

          <button
            className="btn btn-secondary"
            style={{ fontSize: 12, padding: '5px 10px' }}
            onClick={() => showConfirm('Excluir esta coluna?', () => onColumnDelete(col.id))}
          >
            Excluir coluna
          </button>
        </div>
      </div>
      {confirmDialog}
    </>
  );
}
