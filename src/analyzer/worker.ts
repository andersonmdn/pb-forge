import type { WorkerInMessage, WorkerOutMessage } from './worker-protocol';
import type { AnalyzerConfig } from './types';
import { newGlobalAggregator, aggregate } from './aggregator';
import { parseFile } from './streaming-parser';
import { buildProfile } from './reporter';
import { buildTextReport } from './reporter';

let cancelled = false;

async function analyzeFile(
  file: File,
  agg: ReturnType<typeof newGlobalAggregator>,
  config: AnalyzerConfig,
  onProgress: (objects: number) => void,
  signal: { cancelled: boolean },
): Promise<void> {
  let lastReport = 0;

  await parseFile(
    file,
    (obj) => {
      aggregate(obj, agg, config.maxExamplesPerPattern);
      if (agg.objects - lastReport >= 500) {
        lastReport = agg.objects;
        onProgress(agg.objects);
      }
    },
    signal,
  );

  onProgress(agg.objects);
}

self.onmessage = async (e: MessageEvent<WorkerInMessage>) => {
  if (e.data.type === 'cancel') {
    cancelled = true;
    return;
  }

  cancelled = false;
  const { files, config } = e.data;
  const agg = newGlobalAggregator();
  const signal = { cancelled: false };

  try {
    for (let i = 0; i < files.length; i++) {
      if (cancelled) { signal.cancelled = true; break; }

      const file = files[i];

      await analyzeFile(
        file,
        agg,
        config,
        (objects) => {
          const msg: WorkerOutMessage = {
            type: 'progress',
            fileIndex: i,
            totalFiles: files.length,
            objects,
            fileName: file.name,
          };
          self.postMessage(msg);
        },
        signal,
      );

      agg.files++;
    }

    const profile = buildProfile(agg, config);
    const textReport = buildTextReport(profile);

    const msg: WorkerOutMessage = { type: 'result', profile, textReport };
    self.postMessage(msg);
  } catch (err) {
    const msg: WorkerOutMessage = {
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(msg);
  }
};
