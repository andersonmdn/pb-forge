// Contratos de tipo para DataWindowDocument — falham o build se invariantes forem violadas.
// Este arquivo nunca é importado em runtime; só existe para verificação compile-time.

import type {
  DataWindowDocument,
  ColumnObject,
  TextObject,
  GroupObject,
  StandardBinding,
  ValidationIssueSeverity,
} from '../index';
import type { Column, DWText, ColumnGroup, DesignerRow } from '../index';

// ColumnObject é superset de Column
declare const col: Column;
const _col: Omit<ColumnObject, 'band' | 'standard' | 'overrides'> = col;

// TextObject é superset de DWText
declare const txt: DWText;
const _txt: Omit<TextObject, 'standard' | 'overrides'> = txt;

// GroupObject é superset de ColumnGroup
declare const grp: ColumnGroup;
const _grp: Omit<GroupObject, 'standard' | 'overrides'> = grp;

// StandardBinding exige ambos os campos (compile error se incompleto)
const _validBinding: StandardBinding = { standardId: 'std-1', standardVersion: 1 };

// @ts-expect-error standardVersion é obrigatório junto com standardId
const _invalidBinding: StandardBinding = { standardId: 'std-1' };

// DataWindowDocument não tem array global de standards
type _NoGlobalStandards = 'standards' extends keyof DataWindowDocument ? never : true;
const _noStandards: _NoGlobalStandards = true;

// DesignerRow.band aceita apenas 'header' | 'detail'
declare const row: DesignerRow;
const _band: 'header' | 'detail' = row.band;

// ValidationIssueSeverity cobre os três níveis esperados
const _severities: ValidationIssueSeverity[] = ['error', 'warning', 'info'];

void _col;
void _txt;
void _grp;
void _validBinding;
void _invalidBinding;
void _noStandards;
void _band;
void _severities;
