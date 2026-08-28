import type { AnalyzerConfig, CompanyProfile } from './types';

export type WorkerInMessage =
  | { type: 'analyze'; files: File[]; config: AnalyzerConfig }
  | { type: 'cancel' };

export type WorkerOutMessage =
  | { type: 'progress'; fileIndex: number; totalFiles: number; objects: number; fileName: string }
  | { type: 'result'; profile: CompanyProfile; textReport: string }
  | { type: 'error'; message: string };
