import type { BoardSnapshot } from '@/format/types';
import type { ZztWorld } from '../parserTypes';
import { createZztEngine, zztCreateSnapshot } from './ZztEngine';

/** Static board preview for editor/import — no messages, no simulation. */
export function zztPreviewSnapshot(world: ZztWorld, boardIndex: number): BoardSnapshot {
  const engine = createZztEngine(world, boardIndex);
  engine.messageQueue = [];
  engine.activeMessage = null;
  engine.events = [];
  const snap = zztCreateSnapshot(engine);
  return { ...snap, ui: { ...snap.ui, message: undefined } };
}

export function boardIdToZztIndex(boardId: string): number {
  const m = boardId.match(/zzt_board_(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}
