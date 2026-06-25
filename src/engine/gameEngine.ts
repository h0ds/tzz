import type { TzzProject } from '@/format/types';
import type { PlayerCommand } from './Engine';
import type { ZztWorld } from '@/compat-zzt/parserTypes';
import { parseZzt } from '@/compat-zzt/parser';
import {
  createEngine,
  applyCommand,
  createSnapshot,
  drainEvents,
  type EngineState,
} from './Engine';
import {
  createLegacyEngine,
  legacyApplyCommand,
  legacyCreateSnapshot,
  legacyDrainEvents,
  legacyTick,
  type LegacyEngineState,
} from './LegacyEngine';
import {
  createZztEngine,
  zztApplyCommand,
  zztCreateSnapshot,
  zztDrainEvents,
  zztTick,
  type ZztEngineState,
} from '@/compat-zzt/zztRuntime/ZztEngine';
import { getProfile } from './RuntimeProfile';

export type GameEngine =
  | { mode: 'modern'; state: EngineState }
  | { mode: 'legacy'; state: LegacyEngineState }
  | { mode: 'zzt'; state: ZztEngineState };

export function createGameEngine(
  project: TzzProject,
  startBoardId?: string,
  zztWorld?: ZztWorld | null,
): GameEngine {
  if (zztWorld && project.runtimeProfile === 'zzt-3.2-compatible') {
    const startBoard = startBoardId
      ? Number.parseInt(startBoardId.replace('zzt_board_', ''), 10)
      : zztWorld.globals?.playerBoard ?? 0;
    return { mode: 'zzt', state: createZztEngine(zztWorld, startBoard) };
  }
  if (project.runtimeProfile === 'zzt-3.2-compatible') {
    return { mode: 'legacy', state: createLegacyEngine(project, startBoardId) };
  }
  return { mode: 'modern', state: createEngine(project, startBoardId) };
}

export function createGameEngineFromZztBuffer(
  project: TzzProject,
  buffer: ArrayBuffer,
  startBoardId?: string,
): GameEngine {
  const world = parseZzt(buffer);
  return createGameEngine(project, startBoardId, world);
}

export function applyGameCommand(engine: GameEngine, cmd: PlayerCommand): GameEngine {
  if (engine.mode === 'zzt') zztApplyCommand(engine.state, cmd);
  else if (engine.mode === 'legacy') legacyApplyCommand(engine.state, cmd);
  else applyCommand(engine.state, cmd);
  return engine;
}

export function tickGame(engine: GameEngine): GameEngine {
  if (engine.mode === 'zzt') zztTick(engine.state);
  else if (engine.mode === 'legacy') legacyTick(engine.state);
  return engine;
}

export function gameSnapshot(engine: GameEngine) {
  if (engine.mode === 'zzt') return zztCreateSnapshot(engine.state);
  if (engine.mode === 'legacy') return legacyCreateSnapshot(engine.state);
  return createSnapshot(engine.state);
}

export function drainGameEvents(engine: GameEngine) {
  if (engine.mode === 'zzt') return zztDrainEvents(engine.state);
  if (engine.mode === 'legacy') return legacyDrainEvents(engine.state);
  return drainEvents(engine.state);
}

export function getGameTickInterval(project: TzzProject, speedMs?: number): number {
  const profile = getProfile(project.runtimeProfile);
  const base = 1000 / profile.tickRate;
  if (project.runtimeProfile === 'zzt-3.2-compatible' && speedMs !== undefined) {
    return speedMs;
  }
  return base;
}
