import { parseZzt } from './parser';
import { mapZztToProject } from './importMapper';

export type WorkerRequest =
  | { type: 'import-zzt'; fileName: string; buffer: ArrayBuffer };

export type WorkerResponse =
  | { type: 'import-progress'; step: string; current?: number; total?: number }
  | { type: 'import-complete'; project: ReturnType<typeof mapZztToProject>['project']; report: ReturnType<typeof mapZztToProject>['report'] }
  | { type: 'import-error'; message: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'import-zzt') {
    try {
      self.postMessage({ type: 'import-progress', step: 'reading-header' } satisfies WorkerResponse);
      const world = parseZzt(msg.buffer);
      self.postMessage({
        type: 'import-progress',
        step: 'decoding-boards',
        current: world.boardCount,
        total: world.boardCount,
      } satisfies WorkerResponse);
      const { project, report } = mapZztToProject(world, msg.fileName);
      self.postMessage({ type: 'import-progress', step: 'mapping-objects' } satisfies WorkerResponse);
      self.postMessage({ type: 'import-complete', project, report } satisfies WorkerResponse);
    } catch (err) {
      self.postMessage({
        type: 'import-error',
        message: err instanceof Error ? err.message : 'Import failed',
      } satisfies WorkerResponse);
    }
  }
};
