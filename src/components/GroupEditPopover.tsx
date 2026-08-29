import { useEffect, useRef, useState } from 'react';
import type { ColumnGroup, PBAlignment } from '../types';
import { AlignIcon, ALIGN_NAMES, ALIGN_OPTS } from './AlignPopover';

interface Props {
  group: ColumnGroup;
  anchor: { x: number; y: number };
  onTitleChange: (title: string) => void;
  onAlignmentChange: (value: PBAlignment) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function GroupEditPopover({ group, anchor, onTitleChange, onAlignmentChange, onDelete, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(group.title);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { commitTitle(); onClose(); }
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { commitTitle(); onClose(); }
    }
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) { commitTitle(); onClose(); }
    }
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, onClose]);

  function commitTitle() {
    const trimmed = title.trim();
    if (trimmed && trimmed !== group.title) onTitleChange(trimmed);
  }

  function handleDelete() {
    setConfirmDelete(true);
  }

  function handleConfirmDelete() {
    onDelete();
    onClose();
  }

  // Ajusta posição para não sair da viewport
  const popW = 220;
  const popH = 240;
  let left = anchor.x;
  let top = anchor.y + 4;
  if (left + popW > window.innerWidth) left = anchor.x - popW;
  if (top + popH > window.innerHeight) top = anchor.y - popH - 4;

  return (
    <div
      ref={ref}
      className="group-edit-popover"
      style={{ position: 'fixed', left, top, zIndex: 1000 }}
      role="dialog"
      aria-label={`Editar grupo: ${group.title}`}
    >
      <div className="group-edit-popover-section">
        <label className="group-edit-label">Título</label>
        <input
          className="group-edit-input"
          type="text"
          value={title}
          autoFocus
          onChange={e => setTitle(e.target.value)}
        />
      </div>

      <div className="group-edit-popover-section">
        <label className="group-edit-label">Alinhamento</label>
        <div className="group-edit-align-row">
          {ALIGN_OPTS.map(opt => (
            <button
              key={opt.value}
              type="button"
              className={`group-edit-align-btn${group.alignment === opt.value ? ' selected' : ''}`}
              title={ALIGN_NAMES[opt.value]}
              aria-pressed={group.alignment === opt.value}
              onClick={() => onAlignmentChange(opt.value)}
            >
              <AlignIcon value={opt.value} />
            </button>
          ))}
        </div>
      </div>

      <div className="group-edit-popover-footer">
        {confirmDelete ? (
          <div className="group-edit-confirm">
            <span className="group-edit-confirm-msg">Excluir grupo?</span>
            <button type="button" className="group-edit-delete-btn" onClick={handleConfirmDelete}>
              Excluir
            </button>
            <button type="button" className="btn btn-secondary group-edit-cancel-btn" onClick={() => setConfirmDelete(false)}>
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="group-edit-delete-btn"
            onClick={handleDelete}
          >
            Excluir grupo
          </button>
        )}
      </div>
    </div>
  );
}
