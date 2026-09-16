import { useState, useEffect, useRef } from 'react';
import type { Column, ColumnGroup, DWText, DesignerRow, SelectionType, PBAlignment } from '../../types';
import { computeGroupGeometry } from '../../lib/dw-coords';
import DesignerCanvas from './DesignerCanvas';
import DesignerLayers from './DesignerLayers';
import DesignerProperties from './DesignerProperties';
import DesignerImportModal from './DesignerImportModal';
import DesignerCodeModal from './DesignerCodeModal';

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  texts: DWText[];
  rows: DesignerRow[];
  result: string;
  canUndo: boolean;
  canRedo: boolean;
  onNew: () => void;
  onImport: (data: { columns: Column[]; groups: ColumnGroup[]; texts?: DWText[]; rows?: DesignerRow[] }) => void;
  onColumnChangeById: (id: string, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) => void;
  onColumnAlignmentChange: (colId: string, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) => void;
  onColumnClearAlignment: (colId: string, field: 'textAlignment' | 'columnAlignment') => void;
  onColumnResetToAuto: (colId: string) => void;
  onColumnSetWidth: (colId: string, width: number) => void;
  onReorder: (newColumns: Column[]) => void;
  onAddColumn: (atIndex: number) => void;
  onRecalculateX: () => void;
  onGroupUpdate: (id: string, changes: Partial<Pick<ColumnGroup, 'title' | 'columnIds' | 'alignment'>>) => void;
  onGroupDelete: (id: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onObjectMoveStart: () => void;
  onColumnMove: (colId: string, newX: number, newY: number) => void;
  onColumnHeaderMove: (colId: string, newX: number, newY: number) => void;
  onGroupMove: (groupId: string, newX: number, newY: number) => void;
  onResizeStart: () => void;
  onColumnResizeW: (colId: string, newW: number) => void;
  onColumnResizeH: (colId: string, newH: number) => void;
  onColumnHeaderResizeW: (colId: string, newW: number) => void;
  onColumnHeaderResizeH: (colId: string, newH: number) => void;
  onGroupResizeW: (groupId: string, newW: number) => void;
  onGroupResizeH: (groupId: string, newH: number) => void;
  onColumnSetXY: (colId: string, newX: number, newY: number) => void;
  onColumnSetHeight: (colId: string, newH: number) => void;
  onColumnSetHeaderGeometry: (colId: string, changes: {
    headerCustomX?: number;
    headerCustomY?: number;
    headerCustomWidth?: number;
    headerCustomHeight?: number;
  }) => void;
  onGroupSetGeometry: (groupId: string, changes: { customX?: number; customY?: number; customWidth?: number; customHeight?: number }) => void;
  onAddColumnNoHeader: (atIndex: number) => void;
  onColumnAddHeader: (colId: string) => void;
  onColumnRemoveHeader: (colId: string) => void;
  onAddText: (band: 'header' | 'detail') => void;
  onTextMove: (textId: string, newX: number, newY: number) => void;
  onTextResizeW: (textId: string, newW: number) => void;
  onTextResizeH: (textId: string, newH: number) => void;
  onTextSetGeometry: (textId: string, changes: Partial<Pick<DWText, 'x' | 'y' | 'width' | 'height'>>) => void;
  onTextDelete: (textId: string) => void;
  onTextChange: (textId: string, field: 'text' | 'name', value: string) => void;
  onTextAlignmentChange: (textId: string, value: PBAlignment) => void;
  onAddRow: (band: 'header' | 'detail') => void;
  onColumnDelete: (colId: string) => void;
  onRowMove: (rowId: string, newY: number) => void;
  onRowResizeH: (rowId: string, newH: number) => void;
  onRowUpdate: (rowId: string, changes: { y?: number; height?: number }) => void;
  onRowDelete: (rowId: string) => void;
  onColumnSetDetailRow: (colId: string, rowId: string | undefined) => void;
  onColumnSetHeaderRow: (colId: string, rowId: string | undefined) => void;
  onTextSetRow: (textId: string, rowId: string | undefined) => void;
}

export default function Designer({
  columns, groups, texts, rows, result,
  canUndo, canRedo,
  onNew, onImport,
  onColumnChangeById, onColumnAlignmentChange, onColumnClearAlignment,
  onColumnResetToAuto, onColumnSetWidth,
  onReorder, onAddColumn, onRecalculateX,
  onGroupUpdate, onGroupDelete,
  onUndo, onRedo,
  onObjectMoveStart, onColumnMove, onColumnHeaderMove, onGroupMove,
  onResizeStart, onColumnResizeW, onColumnResizeH, onColumnHeaderResizeW, onColumnHeaderResizeH,
  onGroupResizeW, onGroupResizeH,
  onColumnSetXY, onColumnSetHeight, onColumnSetHeaderGeometry, onGroupSetGeometry,
  onAddColumnNoHeader, onColumnAddHeader, onColumnRemoveHeader,
  onAddText, onTextMove, onTextResizeW, onTextResizeH,
  onTextSetGeometry, onTextDelete, onTextChange, onTextAlignmentChange,
  onAddRow,
  onColumnDelete, onRowMove, onRowResizeH, onRowUpdate, onRowDelete,
  onColumnSetDetailRow, onColumnSetHeaderRow, onTextSetRow,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<SelectionType | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showImport, setShowImport] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [showLayers, setShowLayers] = useState(true);
  const [showProps, setShowProps] = useState(true);
  const [textDropdown, setTextDropdown] = useState(false);
  const [colDropdown, setColDropdown] = useState(false);

  const selectedColumn = selectedType === 'column' ? (columns.find(c => c.id === selectedId) ?? null) : null;
  const selectedGroup = selectedType === 'group' ? (groups.find(g => g.id === selectedId) ?? null) : null;
  const selectedText = selectedType === 'text' ? (texts.find(t => t.id === selectedId) ?? null) : null;
  const groupGeo = selectedGroup ? computeGroupGeometry(selectedGroup, columns) : null;

  let statusX: number | null = null;
  let statusY: number | null = null;
  let statusW: number | null = null;
  let statusH: number | null = null;

  if (selectedColumn) {
    statusX = selectedColumn.x;
    statusY = selectedColumn.customY ?? 8;
    statusW = selectedColumn.width;
    statusH = selectedColumn.customHeight ?? 64;
  } else if (selectedGroup) {
    statusX = selectedGroup.customX ?? groupGeo?.x ?? null;
    statusY = selectedGroup.customY ?? 8;
    statusW = selectedGroup.customWidth ?? groupGeo?.width ?? null;
    statusH = selectedGroup.customHeight ?? 64;
  } else if (selectedText) {
    statusX = selectedText.x;
    statusY = selectedText.y;
    statusW = selectedText.width;
    statusH = selectedText.height;
  }

  // Refs para o Delete handler (evita re-register a cada render)
  const deleteRefsSnapshot = useRef({ selectedId, selectedType, onColumnDelete, onTextDelete, onGroupDelete, onRowDelete });
  deleteRefsSnapshot.current = { selectedId, selectedType, onColumnDelete, onTextDelete, onGroupDelete, onRowDelete };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const tag = (document.activeElement as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const { selectedId: sid, selectedType: stype, onColumnDelete: dc, onTextDelete: dt, onGroupDelete: dg, onRowDelete: dr } = deleteRefsSnapshot.current;
      if (!sid || !stype) return;
      e.preventDefault();
      if (stype === 'column') dc(sid);
      if (stype === 'text')   dt(sid);
      if (stype === 'group')  dg(sid);
      if (stype === 'row')    dr(sid);
      setSelectedId(null);
      setSelectedType(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function handleSelect(id: string, type: SelectionType) {
    setSelectedId(id);
    setSelectedType(type);
  }

  function handleDeselect() {
    setSelectedId(null);
    setSelectedType(null);
  }

  function handleAddTextBand(band: 'header' | 'detail') {
    setTextDropdown(false);
    onAddText(band);
  }

  const canGenerateCode = columns.length > 0 || texts.length > 0;

  return (
    <div className="designer">
      <div className="designer-actions">
        <button className="btn btn-secondary" onClick={onNew}>Novo</button>
        <button className="btn btn-secondary" onClick={() => setShowImport(true)}>Importar</button>
        <div className="designer-actions-sep" />
        <div className="designer-actions-dropdown-wrap">
          <button
            className="btn btn-secondary"
            onClick={() => setColDropdown(v => !v)}
            title="Adicionar coluna"
          >
            + Coluna ▾
          </button>
          {colDropdown && (
            <div className="designer-actions-dropdown">
              <button
                className="designer-actions-dropdown-item"
                onClick={() => { setColDropdown(false); onAddColumn(columns.length); }}
              >
                Com Header
              </button>
              <button
                className="designer-actions-dropdown-item"
                onClick={() => { setColDropdown(false); onAddColumnNoHeader(columns.length); }}
              >
                Somente Coluna
              </button>
            </div>
          )}
        </div>
        <div className="designer-actions-dropdown-wrap">
          <button
            className="btn btn-secondary"
            onClick={() => setTextDropdown(v => !v)}
            title="Adicionar texto autônomo"
          >
            + Texto ▾
          </button>
          {textDropdown && (
            <div className="designer-actions-dropdown">
              <button className="designer-actions-dropdown-item" onClick={() => handleAddTextBand('header')}>
                Header
              </button>
              <button className="designer-actions-dropdown-item" onClick={() => handleAddTextBand('detail')}>
                Detail
              </button>
            </div>
          )}
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => onAddRow('header')}
          title="Adicionar guia de linha no Header"
        >
          + Linha Header
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => onAddRow('detail')}
          title="Adicionar guia de linha no Detail"
        >
          + Linha Detail
        </button>
        <button
          className="btn btn-secondary"
          onClick={onRecalculateX}
          disabled={columns.length === 0}
          title="Recalcular X sequencial preservando Width"
        >
          Recalcular X
        </button>
        <div className="designer-actions-sep" />
        <button className="btn btn-secondary" onClick={onUndo} disabled={!canUndo} title="Desfazer (Ctrl+Z)" aria-label="Desfazer">↶</button>
        <button className="btn btn-secondary" onClick={onRedo} disabled={!canRedo} title="Refazer (Ctrl+Y)" aria-label="Refazer">↷</button>
        <div className="designer-actions-sep" />
        <span className="designer-zoom-label">Zoom</span>
        <select
          className="btn btn-secondary designer-zoom-select"
          value={zoom}
          onChange={e => setZoom(Number(e.target.value))}
          aria-label="Nível de zoom"
        >
          <option value={0.5}>50%</option>
          <option value={0.75}>75%</option>
          <option value={1}>100%</option>
          <option value={1.25}>125%</option>
          <option value={1.5}>150%</option>
        </select>
        <div className="designer-actions-sep" />
        <button
          className="btn btn-secondary"
          onClick={() => setShowCode(true)}
          disabled={!canGenerateCode}
          title="Ver código DataWindow gerado"
        >
          Gerar código
        </button>
        <div className="designer-actions-spacer" />
        <button
          className={`btn btn-secondary designer-panel-toggle${showLayers ? ' designer-panel-toggle--active' : ''}`}
          onClick={() => setShowLayers(v => !v)}
          title={showLayers ? 'Recolher objetos' : 'Expandir objetos'}
        >
          ☰
        </button>
        <button
          className={`btn btn-secondary designer-panel-toggle${showProps ? ' designer-panel-toggle--active' : ''}`}
          onClick={() => setShowProps(v => !v)}
          title={showProps ? 'Recolher propriedades' : 'Expandir propriedades'}
        >
          ⊞
        </button>
      </div>

      <div className="designer-body">
        {showLayers && (
          <DesignerLayers
            columns={columns}
            groups={groups}
            texts={texts}
            rows={rows}
            selectedId={selectedId}
            selectedType={selectedType}
            onSelect={handleSelect}
            onReorder={onReorder}
          />
        )}

        <DesignerCanvas
          columns={columns}
          groups={groups}
          texts={texts}
          rows={rows}
          zoom={zoom}
          selectedId={selectedId}
          selectedType={selectedType}
          onObjectSelect={handleSelect}
          onDeselect={handleDeselect}
          onMoveStart={onObjectMoveStart}
          onColumnMove={onColumnMove}
          onColumnHeaderMove={onColumnHeaderMove}
          onGroupMove={onGroupMove}
          onTextMove={onTextMove}
          onResizeStart={onResizeStart}
          onColumnResizeW={onColumnResizeW}
          onColumnResizeH={onColumnResizeH}
          onColumnHeaderResizeW={onColumnHeaderResizeW}
          onColumnHeaderResizeH={onColumnHeaderResizeH}
          onGroupResizeW={onGroupResizeW}
          onGroupResizeH={onGroupResizeH}
          onTextResizeW={onTextResizeW}
          onTextResizeH={onTextResizeH}
          onColumnResetToAuto={onColumnResetToAuto}
          onRowMove={onRowMove}
          onRowResizeH={onRowResizeH}
        />

        {showProps && (
          <DesignerProperties
            columns={columns}
            groups={groups}
            texts={texts}
            selectedId={selectedId}
            selectedType={selectedType}
            onColumnChangeById={onColumnChangeById}
            onColumnAlignmentChange={onColumnAlignmentChange}
            onColumnClearAlignment={onColumnClearAlignment}
            onColumnSetWidth={onColumnSetWidth}
            onColumnResetToAuto={onColumnResetToAuto}
            onColumnSetXY={onColumnSetXY}
            onColumnSetHeight={onColumnSetHeight}
            onColumnSetHeaderGeometry={onColumnSetHeaderGeometry}
            onColumnAddHeader={onColumnAddHeader}
            onColumnRemoveHeader={onColumnRemoveHeader}
            onGroupUpdate={onGroupUpdate}
            onGroupDelete={onGroupDelete}
            onGroupSetGeometry={onGroupSetGeometry}
            onTextChange={onTextChange}
            onTextAlignmentChange={onTextAlignmentChange}
            onTextSetGeometry={onTextSetGeometry}
            onTextDelete={onTextDelete}
            rows={rows}
            onColumnDelete={onColumnDelete}
            onRowUpdate={onRowUpdate}
            onRowDelete={onRowDelete}
            onColumnSetDetailRow={onColumnSetDetailRow}
            onColumnSetHeaderRow={onColumnSetHeaderRow}
            onTextSetRow={onTextSetRow}
          />
        )}
      </div>

      <div className="designer-statusbar">
        {selectedId !== null && statusX !== null ? (
          <>
            <div className="designer-statusbar-item">
              <span>X:</span><span className="designer-statusbar-value">{statusX}</span>
            </div>
            <div className="designer-statusbar-item">
              <span>Y:</span><span className="designer-statusbar-value">{statusY}</span>
            </div>
            <div className="designer-statusbar-item">
              <span>W:</span><span className="designer-statusbar-value">{statusW}</span>
            </div>
            <div className="designer-statusbar-item">
              <span>H:</span><span className="designer-statusbar-value">{statusH}</span>
            </div>
            {selectedColumn && (
              <div className="designer-statusbar-item">
                <span>Modo:</span>
                <span className="designer-statusbar-value">{selectedColumn.widthMode ?? 'auto'}</span>
              </div>
            )}
            {selectedText && (
              <div className="designer-statusbar-item">
                <span>Band:</span>
                <span className="designer-statusbar-value">{selectedText.band}</span>
              </div>
            )}
          </>
        ) : (
          <span>Nenhum objeto selecionado</span>
        )}
      </div>

      {showImport && (
        <DesignerImportModal
          onImport={data => { onImport(data); setShowImport(false); }}
          onClose={() => setShowImport(false)}
        />
      )}

      {showCode && result && (
        <DesignerCodeModal result={result} onClose={() => setShowCode(false)} />
      )}
    </div>
  );
}
