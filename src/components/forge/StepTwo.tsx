import { useState, useRef, useEffect } from 'react';
import type { Column, ColumnGroup, PBAlignment } from '../../types';
import { AlignPopover, AlignIcon, ALIGN_NAMES } from '../AlignPopover';
import ConfirmDialog from '../ConfirmDialog';

function AlignPicker({
  value,
  label,
  onChange,
}: {
  value: PBAlignment;
  label: string;
  onChange: (v: PBAlignment) => void;
}) {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  function handleOpen() {
    if (!btnRef.current) return;
    if (anchor) { setAnchor(null); return; }
    const rect = btnRef.current.getBoundingClientRect();
    const popW = 148, popH = 200;
    let x = rect.right - popW;
    let y = rect.bottom + 4;
    if (x < 0) x = rect.left;
    if (y + popH > window.innerHeight) y = rect.top - popH - 4;
    setAnchor({ x, y });
  }

  return (
    <div className="align-picker">
      <button
        ref={btnRef}
        type="button"
        className={`align-picker-btn${anchor ? ' open' : ''}`}
        title={`${label}: ${ALIGN_NAMES[value]}`}
        aria-label={`${label}: ${ALIGN_NAMES[value]}. Clique para alterar`}
        aria-haspopup="listbox"
        aria-expanded={!!anchor}
        onClick={handleOpen}
      >
        <AlignIcon value={value} />
      </button>
      {anchor && (
        <AlignPopover
          value={value}
          onChange={v => { onChange(v); setAnchor(null); }}
          onClose={() => setAnchor(null)}
          anchor={anchor}
        />
      )}
    </div>
  );
}

interface GroupFormState {
  id?: string;
  title: string;
  columnIds: string[];
  alignment: PBAlignment;
}

interface Props {
  columns: Column[];
  groups: ColumnGroup[];
  onColumnChange: (index: number, field: 'name' | 'header' | 'maxChars' | 'mockValue', value: string) => void;
  onColumnPaste: (startIndex: number, field: 'header' | 'maxChars' | 'mockValue', lines: string[]) => void;
  onAddColumn: (atIndex: number) => void;
  onRemoveColumn: (index: number) => void;
  onReorder: (newColumns: Column[]) => void;
  onDuplicateColumn: (index: number) => void;
  onColumnAlignmentChange: (index: number, field: 'textAlignment' | 'columnAlignment', value: PBAlignment) => void;
  onColumnResetToAuto?: (index: number) => void;
  onRecalculateX?: () => void;
  onGroupCreate: (title: string, columnIds: string[], alignment: PBAlignment) => void;
  onGroupUpdate: (id: string, changes: Partial<Pick<ColumnGroup, 'title' | 'columnIds' | 'alignment'>>) => void;
  onGroupDelete: (id: string) => void;
}

export default function StepTwo({
  columns,
  groups,
  onColumnChange,
  onColumnPaste,
  onAddColumn,
  onRemoveColumn,
  onReorder,
  onDuplicateColumn,
  onColumnAlignmentChange,
  onColumnResetToAuto,
  onRecalculateX,
  onGroupCreate,
  onGroupUpdate,
  onGroupDelete,
}: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);
  const dragNode = useRef<HTMLTableRowElement | null>(null);

  const [groupForm, setGroupForm] = useState<GroupFormState | null>(null);
  const [openGroupMenuId, setOpenGroupMenuId] = useState<string | null>(null);
  const [showDimensions, setShowDimensions] = useState(false);
  const [pendingDeleteGroupId, setPendingDeleteGroupId] = useState<string | null>(null);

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

  useEffect(() => {
    if (openGroupMenuId === null) return;
    function handleOutside(e: MouseEvent) {
      if (!(e.target as Element).closest?.('.group-menu-wrap')) setOpenGroupMenuId(null);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenGroupMenuId(null);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openGroupMenuId]);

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

  function openGroupCreate() {
    setGroupForm({ title: '', columnIds: [], alignment: 2 });
    setOpenGroupMenuId(null);
  }

  function openGroupEdit(group: ColumnGroup) {
    setGroupForm({ id: group.id, title: group.title, columnIds: [...group.columnIds], alignment: group.alignment });
    setOpenGroupMenuId(null);
  }

  function handleGroupFormToggleColumn(colId: string) {
    if (!groupForm) return;
    const exists = groupForm.columnIds.includes(colId);
    setGroupForm({
      ...groupForm,
      columnIds: exists
        ? groupForm.columnIds.filter(id => id !== colId)
        : [...groupForm.columnIds, colId],
    });
  }

  function handleGroupFormSubmit() {
    if (!groupForm) return;
    const title = groupForm.title.trim();
    if (!title) return;
    if (groupForm.columnIds.length === 0) return;

    if (groupForm.id) {
      onGroupUpdate(groupForm.id, { title, columnIds: groupForm.columnIds, alignment: groupForm.alignment });
    } else {
      onGroupCreate(title, groupForm.columnIds, groupForm.alignment);
    }
    setGroupForm(null);
  }

  function handleGroupDelete(id: string) {
    setPendingDeleteGroupId(id);
  }

  function handleConfirmGroupDelete() {
    if (pendingDeleteGroupId) {
      onGroupDelete(pendingDeleteGroupId);
      setOpenGroupMenuId(null);
    }
    setPendingDeleteGroupId(null);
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
        <div className="recalc-x-wrap">
          <button
            className="btn-recalc-x"
            onClick={onRecalculateX}
          >
            Recalcular X
          </button>
          <span className="recalc-x-hint">Remove gaps entre colunas mantendo as larguras atuais</span>
        </div>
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
              {showDimensions ? (
                <>
                  <th className="text-right col-sep th-width-hdr" title="Width em PBU">
                    <button className="dim-toggle-btn" title="Ocultar" onClick={() => setShowDimensions(false)}>◂</button>
                    Width
                  </th>
                  <th className="text-right" title="Posição X em PBU">X</th>
                </>
              ) : (
                <th className="col-sep th-dim-collapsed" title="Mostrar Width e X">
                  <button className="dim-toggle-btn dim-toggle-expand" onClick={() => setShowDimensions(true)}>W/X ▸</button>
                </th>
              )}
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
                {showDimensions ? (
                  <>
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
                  </>
                ) : (
                  <td className="td-dim-collapsed col-sep" />
                )}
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
                <td className={`td-align td-halign col-sep${(col.textAlignment ?? 2) !== 2 ? ' td-align--exception' : ''}`}>
                  <AlignPicker
                    value={col.textAlignment ?? 2}
                    label="H.Align"
                    onChange={v => onColumnAlignmentChange(index, 'textAlignment', v)}
                  />
                </td>
                <td className={`td-align td-dalign${(col.columnAlignment ?? 0) !== 0 ? ' td-align--exception' : ''}`}>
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
              <td colSpan={showDimensions ? 11 : 10}>
                <button className="btn-add-footer" onClick={() => onAddColumn(columns.length)}>
                  ⊕ Adicionar coluna
                </button>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Painel de Grupos de Header */}
      <div className="groups-panel">
        <h3 className="groups-panel-title">Grupos de Header</h3>

        {groups.length > 0 && (
          <ul className="groups-list">
            {groups.map(group => {
              const colCount = group.columnIds.filter(id => columns.some(c => c.id === id)).length;
              return (
                <li key={group.id} className="group-item">
                  <span className="group-item-title">{group.title}</span>
                  <span className="group-item-meta">{colCount} {colCount === 1 ? 'coluna' : 'colunas'}</span>
                  <span className="group-item-align">
                    <AlignIcon value={group.alignment} />
                  </span>
                  <div className="group-menu-wrap">
                    <button
                      className="btn-menu"
                      title="Ações do grupo"
                      aria-haspopup="menu"
                      aria-expanded={openGroupMenuId === group.id}
                      onClick={e => {
                        e.stopPropagation();
                        setOpenGroupMenuId(openGroupMenuId === group.id ? null : group.id);
                      }}
                    >
                      ⋮
                    </button>
                    {openGroupMenuId === group.id && (
                      <div className="col-menu" role="menu">
                        <button role="menuitem" onClick={() => openGroupEdit(group)}>
                          Editar
                        </button>
                        <div className="col-menu-divider" />
                        <button
                          role="menuitem"
                          className="menu-item-danger"
                          onClick={() => handleGroupDelete(group.id)}
                        >
                          Excluir grupo
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {groups.length === 0 && !groupForm && (
          <p className="hint groups-empty-hint">Nenhum grupo definido. Grupos geram um <code>text(band=header)</code> adicional acima dos headers normais.</p>
        )}

        {!groupForm && (
          <button className="btn-add-group" onClick={openGroupCreate}>
            ⊕ Adicionar grupo
          </button>
        )}

        {groupForm && (
          <div className="group-form">
            <div className="group-form-header">
              <strong>{groupForm.id ? 'Editar grupo' : 'Novo grupo'}</strong>
            </div>

            <label className="group-form-label">
              Título
              <input
                type="text"
                className="group-form-input"
                value={groupForm.title}
                placeholder="Ex: Corte / Desligamento"
                autoFocus
                onChange={e => setGroupForm({ ...groupForm, title: e.target.value })}
                onKeyDown={e => { if (e.key === 'Enter') handleGroupFormSubmit(); if (e.key === 'Escape') setGroupForm(null); }}
              />
            </label>

            <div className="group-form-label">
              Alinhamento
              <div className="group-form-align-row">
                <AlignPicker
                  value={groupForm.alignment}
                  label="Alinhamento do grupo"
                  onChange={v => setGroupForm({ ...groupForm, alignment: v })}
                />
                <span className="group-form-align-name">{ALIGN_NAMES[groupForm.alignment]}</span>
              </div>
            </div>

            <div className="group-form-label">
              Colunas abrangidas
              <div className="group-form-cols">
                {columns.map(col => (
                  <label key={col.id} className="group-form-col-item">
                    <input
                      type="checkbox"
                      checked={groupForm.columnIds.includes(col.id)}
                      onChange={() => handleGroupFormToggleColumn(col.id)}
                    />
                    <span className="group-form-col-name">{col.header || col.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="group-form-actions">
              <button
                className="btn btn-primary"
                onClick={handleGroupFormSubmit}
                disabled={!groupForm.title.trim() || groupForm.columnIds.length === 0}
              >
                {groupForm.id ? 'Salvar' : 'Criar grupo'}
              </button>
              <button className="btn btn-secondary" onClick={() => setGroupForm(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDeleteGroupId !== null}
        title="Excluir grupo"
        message="Excluir este grupo? As colunas não serão removidas."
        confirmLabel="Excluir"
        cancelLabel="Cancelar"
        onConfirm={handleConfirmGroupDelete}
        onCancel={() => setPendingDeleteGroupId(null)}
      />
    </div>
  );
}
