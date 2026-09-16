import type { DataWindowDocument, ValidationIssue } from '../../types';

export function validateDocument(doc: DataWindowDocument): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const allIds = [
    ...doc.columns.map(c => c.id),
    ...doc.texts.map(t => t.id),
    ...doc.groups.map(g => g.id),
    ...doc.rows.map(r => r.id),
  ];

  const seen = new Set<string>();
  for (const id of allIds) {
    if (seen.has(id)) {
      issues.push({
        id: crypto.randomUUID(),
        severity: 'error',
        code: 'DUPLICATE_ID',
        objectId: id,
        message: `ID duplicado no documento: "${id}"`,
        fixHint: 'Garanta que cada objeto tenha um UUID único.',
      });
    }
    seen.add(id);
  }

  return issues;
}
