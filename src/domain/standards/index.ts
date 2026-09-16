export type { StandardDefinition } from '../../types';
export type { DeleteStrategy } from '../standards-registry';
export {
  resolveStandard,
  listStandards,
  createStandard,
  updateStandard,
  duplicateStandard,
  setStandardEnabled,
  deleteStandard,
  resetRegistry,
  loadRegistry,
} from '../standards-registry';
