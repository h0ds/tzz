/**
 * Builtin ZZT element behaviors: passages, transporters, pushers, duplicators, darkness.
 */
import type { ZztBoard, ZztTile, ZztWorld } from '../parserTypes';
import {
  E_DUPLICATOR,
  E_EMPTY,
  E_OBJECT,
  E_PASSAGE,
  E_PUSHER,
  E_RICOCHET,
  E_TRANSPORTER,
  tileIndex,
} from './elements';
import type { ZztActor, ZztEngineState } from './ZztEngine';

export type Bullet = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: number;
  fromPlayer: boolean;
};

const TRANSPORT_DIR: Record<number, [number, number]> = {
  0x18: [0, -1], 0x19: [0, 1], 0x1a: [-1, 0], 0x1b: [1, 0],
  0x1c: [0, -1], 0x1d: [0, 1], 0x1e: [-1, 0], 0x1f: [1, 0],
};

export function transporterDelta(color: number, stepX: number, stepY: number): [number, number] {
  if (stepX !== 0 || stepY !== 0) return [stepX, stepY];
  const low = color & 0x1f;
  return TRANSPORT_DIR[low] ?? TRANSPORT_DIR[color & 0x0f] ?? [0, -1];
}

export function findPassageDestination(
  world: ZztWorld,
  fromBoard: number,
  passageColor: number,
): { boardIndex: number; x: number; y: number } | null {
  for (let bi = 0; bi < world.boards.length; bi++) {
    if (bi === fromBoard) continue;
    const board = world.boards[bi];
    for (let y = 0; y < board.height; y++) {
      for (let x = 0; x < board.width; x++) {
        const t = board.tiles[tileIndex(x, y)];
        if (t.elementId === E_PASSAGE && t.color === passageColor) {
          return { boardIndex: bi, x, y };
        }
      }
    }
  }
  return null;
}

export function isLit(state: ZztEngineState, x: number, y: number): boolean {
  if (!state.isDark) return true;
  if (state.torchCycles > 0 || state.energyCycles > 0) return true;
  const player = state.actors.find((a) => a.index === 0 && !a.dead);
  if (!player) return false;
  const dist = Math.abs(x - player.x) + Math.abs(y - player.y);
  return dist <= 1;
}

export function tickDarkness(state: ZztEngineState) {
  if (!state.isDark) return;
  if (state.torchCycles > 0) state.torchCycles--;
  else if (state.energyCycles > 0) state.energyCycles--;
}

export function tryUseTorch(state: ZztEngineState): boolean {
  if (!state.isDark) return false;
  if (state.inventory.torches <= 0) {
    return false;
  }
  state.inventory.torches--;
  state.torchCycles = 35;
  state.events.push({ type: 'inventory-changed' });
  return true;
}

export function spawnBullet(
  state: ZztEngineState,
  x: number,
  y: number,
  dx: number,
  dy: number,
  fromPlayer: boolean,
  color = 0x1f,
) {
  if (dx === 0 && dy === 0) return;
  const nx = x + dx;
  const ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= 60 || ny >= 25) return;
  state.bullets.push({ x: nx, y: ny, dx, dy, color, fromPlayer });
}

export function tickBullets(
  state: ZztEngineState,
  isBlocked: (x: number, y: number) => boolean,
  onHit: (x: number, y: number, fromPlayer: boolean) => void,
) {
  const next: Bullet[] = [];
  for (const b of state.bullets) {
    const nx = b.x + b.dx;
    const ny = b.y + b.dy;
    if (nx < 0 || ny < 0 || nx >= 60 || ny >= 25) continue;
    const tile = state.tiles[tileIndex(nx, ny)];
    if (tile.elementId === E_RICOCHET) {
      next.push({ ...b, x: nx, y: ny, dx: -b.dx, dy: -b.dy });
      continue;
    }
    if (isBlocked(nx, ny)) {
      onHit(nx, ny, b.fromPlayer);
      continue;
    }
    next.push({ ...b, x: nx, y: ny });
  }
  state.bullets = next;
}

export function runDuplicator(state: ZztEngineState, actor: ZztActor) {
  const dx = actor.stepX || 0;
  const dy = actor.stepY || -1;
  const nx = actor.x + dx;
  const ny = actor.y + dy;
  const target = state.tiles[tileIndex(nx, ny)];
  if (target?.elementId === E_EMPTY || target?.elementId === 0) {
    state.tiles[tileIndex(nx, ny)] = { elementId: E_OBJECT, color: actor.color };
  }
}

export function runPusher(
  _state: ZztEngineState,
  actor: ZztActor,
  moveActor: (a: ZztActor, nx: number, ny: number) => void,
  isBlocked: (x: number, y: number, mover?: ZztActor) => boolean,
  actorAt: (x: number, y: number, exclude?: string) => ZztActor | undefined,
) {
  const dx = actor.stepX || 0;
  const dy = actor.stepY || -1;
  const nx = actor.x + dx;
  const ny = actor.y + dy;
  const pushed = actorAt(nx, ny, actor.runtimeId);
  if (!pushed) return;
  const px = nx + dx;
  const py = ny + dy;
  if (!isBlocked(px, py, pushed)) moveActor(pushed, px, py);
}

export function runTransporter(
  _state: ZztEngineState,
  actor: ZztActor,
  moveActor: (a: ZztActor, nx: number, ny: number) => void,
  isBlocked: (x: number, y: number, mover?: ZztActor) => boolean,
) {
  const [dx, dy] = transporterDelta(actor.color, actor.stepX, actor.stepY);
  const nx = actor.x + dx;
  const ny = actor.y + dy;
  if (!isBlocked(nx, ny, actor)) moveActor(actor, nx, ny);
}

export function statElementForBoard(stat: { code?: string; underTile: ZztTile }, surface: ZztTile, isPlayer: boolean): number {
  if (isPlayer) return 2;
  if (stat.code?.includes('@')) {
    if ([3, 4, 5, 6, 7, 8, 9, 52].includes(surface.elementId)) return surface.elementId;
    if (surface.elementId === E_DUPLICATOR) return E_DUPLICATOR;
    if (surface.elementId === E_PUSHER) return E_PUSHER;
    if (surface.elementId === E_TRANSPORTER) return E_TRANSPORTER;
    return E_OBJECT;
  }
  return surface.elementId || stat.underTile.elementId;
}

export function shouldSpawnTileActorForElement(elementId: number): boolean {
  return elementId === E_DUPLICATOR || elementId === E_PUSHER || elementId === E_TRANSPORTER
    || (elementId >= 23 && elementId <= 36) || elementId === 45 || elementId === 46
    || elementId === 47 || elementId === 48 || elementId === 49;
}

export function boardIsDark(board: ZztBoard): boolean {
  return !!board.isDark;
}
