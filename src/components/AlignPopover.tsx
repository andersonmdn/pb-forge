import { useEffect, useRef } from 'react';
import type { PBAlignment } from '../types';

export const ALIGN_OPTS: { value: PBAlignment; title: string }[] = [
  { value: 0, title: 'Alinhar à esquerda' },
  { value: 2, title: 'Centralizar' },
  { value: 1, title: 'Alinhar à direita' },
  { value: 3, title: 'Justificar' },
];

export const ALIGN_NAMES: Record<PBAlignment, string> = {
  0: 'Esquerda',
  1: 'Direita',
  2: 'Centro',
  3: 'Justificado',
};

export function AlignIcon({ value }: { value: PBAlignment }) {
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

interface AlignPopoverProps {
  value: PBAlignment;
  onChange: (v: PBAlignment) => void;
  onClose: () => void;
  /** Coordenadas viewport (clientX/Y) onde o popover deve aparecer. */
  anchor: { x: number; y: number };
}

export function AlignPopover({ value, onChange, onClose, anchor }: AlignPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="align-popover"
      role="listbox"
      style={{ position: 'fixed', left: anchor.x, top: anchor.y, right: 'auto', zIndex: 1000 }}
    >
      {ALIGN_OPTS.map(opt => (
        <button
          key={opt.value}
          type="button"
          role="option"
          aria-selected={value === opt.value}
          className={`align-popover-opt${value === opt.value ? ' selected' : ''}`}
          title={opt.title}
          onClick={() => { onChange(opt.value); onClose(); }}
        >
          <AlignIcon value={opt.value} />
          <span>{ALIGN_NAMES[opt.value]}</span>
        </button>
      ))}
    </div>
  );
}
