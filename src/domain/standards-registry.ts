import type { StandardDefinition } from '../types';
import catalogData from '../standards/catalog.json';

export type DeleteStrategy = 'deactivate' | 'migrate' | 'block';

const CATALOG_STANDARDS = catalogData.standards as StandardDefinition[];

let registry: StandardDefinition[] = CATALOG_STANDARDS.map(s => ({ ...s }));

function latestVersion(id: string): StandardDefinition | undefined {
  const all = registry.filter(s => s.id === id);
  if (all.length === 0) return undefined;
  return all.reduce((a, b) => (b.version > a.version ? b : a));
}

function findExact(id: string, version: number): StandardDefinition | undefined {
  return registry.find(s => s.id === id && s.version === version);
}

function notFoundMsg(id: string, version?: number): string {
  return version !== undefined
    ? `Padrão não encontrado: "${id}" v${version}.`
    : `Padrão não encontrado: "${id}".`;
}

/**
 * Retorna o padrão ativo. Lança erro descritivo se não encontrado ou desativado.
 * Se version for omitido, retorna a versão mais recente habilitada.
 */
export function resolveStandard(id: string, version?: number): StandardDefinition {
  const standard = version !== undefined ? findExact(id, version) : latestVersion(id);
  if (!standard) throw new Error(notFoundMsg(id, version));
  if (!standard.enabled) {
    throw new Error(
      `Padrão desativado: "${id}" v${standard.version}. Ative-o antes de usar.`,
    );
  }
  return standard;
}

export function listStandards(filter?: {
  category?: StandardDefinition['category'];
  enabled?: boolean;
}): StandardDefinition[] {
  let result = [...registry];
  if (filter?.category !== undefined) result = result.filter(s => s.category === filter.category);
  if (filter?.enabled !== undefined) result = result.filter(s => s.enabled === filter.enabled);
  return result;
}

export function createStandard(
  def: Omit<StandardDefinition, 'id' | 'version'> & { id?: string },
): StandardDefinition {
  const id = def.id ?? crypto.randomUUID();
  const existing = registry.filter(s => s.id === id);
  const version = existing.length > 0 ? Math.max(...existing.map(s => s.version)) + 1 : 1;
  const standard: StandardDefinition = { ...def, id, version };
  registry.push(standard);
  return standard;
}

export function updateStandard(
  id: string,
  patch: Partial<Omit<StandardDefinition, 'id' | 'version'>>,
  version?: number,
): StandardDefinition {
  const target = version !== undefined ? findExact(id, version) : latestVersion(id);
  if (!target) throw new Error(notFoundMsg(id, version));
  const updated: StandardDefinition = { ...target, ...patch };
  registry = registry.map(s => (s.id === id && s.version === target.version ? updated : s));
  return updated;
}

export function duplicateStandard(id: string, sourceVersion?: number): StandardDefinition {
  const source = sourceVersion !== undefined ? findExact(id, sourceVersion) : latestVersion(id);
  if (!source) throw new Error(`Padrão não encontrado para duplicar: ${notFoundMsg(id, sourceVersion)}`);
  const copy: StandardDefinition = {
    ...source,
    id: crypto.randomUUID(),
    version: 1,
    name: `${source.name} (cópia)`,
  };
  registry.push(copy);
  return copy;
}

export function setStandardEnabled(id: string, enabled: boolean, version?: number): void {
  const target = version !== undefined ? findExact(id, version) : latestVersion(id);
  if (!target) throw new Error(notFoundMsg(id, version));
  registry = registry.map(s =>
    s.id === id && s.version === target.version ? { ...s, enabled } : s,
  );
}

/**
 * Remove um padrão do registry, exigindo estratégia explícita quando em uso.
 * - usedIds: IDs de padrões referenciados por objetos do documento atual
 * - 'deactivate': desativa em vez de remover (seguro)
 * - 'migrate': remove; migração dos objetos vinculados é responsabilidade do chamador
 * - 'block': lança erro se o padrão estiver em uso
 */
export function deleteStandard(
  id: string,
  usedIds: string[],
  strategy: DeleteStrategy,
  version?: number,
): void {
  const target = version !== undefined ? findExact(id, version) : latestVersion(id);
  if (!target) throw new Error(notFoundMsg(id, version));
  if (usedIds.includes(id)) {
    if (strategy === 'block') {
      throw new Error(
        `Padrão "${id}" está em uso. Use "deactivate" ou "migrate" como estratégia.`,
      );
    }
    if (strategy === 'deactivate') {
      setStandardEnabled(id, false, target.version);
      return;
    }
  }
  registry = registry.filter(s => !(s.id === id && s.version === target.version));
}

/** Restaura o registry ao catálogo built-in. */
export function resetRegistry(): void {
  registry = CATALOG_STANDARDS.map(s => ({ ...s }));
}

/** Substitui completamente o registry (útil em testes isolados). */
export function loadRegistry(standards: StandardDefinition[]): void {
  registry = standards.map(s => ({ ...s }));
}
