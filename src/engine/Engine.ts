import type { BoardSnapshot, InventoryState, RenderableObject, RuntimeEvent, RuntimeHudState, TzzBoard, TzzObject, TzzProject } from '@/format/types';
import { terrainIndex } from '@/format/types';
import { getProfile } from './RuntimeProfile';
import { TERRAIN_PALETTE } from '@/renderer/Palette';

export type PlayerCommand =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'shoot'; dx: number; dy: number }
  | { type: 'use-torch' }
  | { type: 'wait' }
  | { type: 'confirm' }
  | { type: 'cancel' };

type RuntimeObject = TzzObject & { runtimeId: string };

export type EngineState = {
  project: TzzProject;
  boardId: string;
  objects: RuntimeObject[];
  inventory: InventoryState;
  flags: Record<string, boolean>;
  events: RuntimeEvent[];
  messageQueue: string[];
  activeMessage: string | null;
  tick: number;
  gameOver: boolean;
  won: boolean;
};

let nextRuntimeId = 1;

function rid(): string {
  return `rt_${nextRuntimeId++}`;
}

function defaultInventory(): InventoryState {
  return { health: 100, ammo: 0, gems: 0, torches: 0, score: 0, keys: [] };
}

function cloneObjects(board: TzzBoard): RuntimeObject[] {
  return board.objects.map((o) => ({ ...o, runtimeId: rid() }));
}

function findPlayer(objects: RuntimeObject[]): RuntimeObject | undefined {
  return objects.find((o) => o.type === 'player');
}

function isSolidTerrain(type: string): boolean {
  return ['wall', 'breakable-wall', 'water', 'forest'].includes(type);
}

function objectAt(objects: RuntimeObject[], x: number, y: number, exclude?: string): RuntimeObject | undefined {
  return objects.find((o) => o.x === x && o.y === y && o.runtimeId !== exclude);
}

function parseTzzScript(source: string): Record<string, string> {
  const props: Record<string, string> = {};
  for (const line of source.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('@')) {
      const [key, ...rest] = trimmed.slice(1).split(/\s+/);
      props[key.toLowerCase()] = rest.join(' ');
    }
  }
  return props;
}

export function createEngine(project: TzzProject, startBoardId?: string): EngineState {
  nextRuntimeId = 1;
  const boardId = startBoardId ?? project.startBoardId;
  const board = project.boards[boardId];
  if (!board) throw new Error(`Board not found: ${boardId}`);

  return {
    project,
    boardId,
    objects: cloneObjects(board),
    inventory: defaultInventory(),
    flags: {},
    events: [],
    messageQueue: [],
    activeMessage: null,
    tick: 0,
    gameOver: false,
    won: false,
  };
}

export function getCurrentBoard(state: EngineState): TzzBoard {
  const board = state.project.boards[state.boardId];
  if (!board) throw new Error(`Board not found: ${state.boardId}`);
  return board;
}

function pushEvent(state: EngineState, event: RuntimeEvent) {
  state.events.push(event);
  if (event.type === 'message') {
    state.messageQueue.push(event.text);
    if (!state.activeMessage) {
      state.activeMessage = state.messageQueue.shift() ?? null;
    }
  }
}

function showMessage(state: EngineState, text: string) {
  pushEvent(state, { type: 'message', text });
}

function dismissMessage(state: EngineState) {
  state.activeMessage = state.messageQueue.shift() ?? null;
}

function handleSign(state: EngineState, obj: RuntimeObject) {
  const source = obj.script?.source ?? '';
  const props = parseTzzScript(source);
  const text = props.text ?? props.say ?? '...';
  showMessage(state, text);
}

function handleScroll(state: EngineState, obj: RuntimeObject) {
  const source = obj.script?.source ?? '';
  const props = parseTzzScript(source);
  showMessage(state, props.text ?? 'The scroll is blank.');
  state.objects = state.objects.filter((o) => o.runtimeId !== obj.runtimeId);
}

function handleKeyPickup(state: EngineState, obj: RuntimeObject) {
  const color = (obj.properties?.color as string) ?? obj.fg;
  if (!state.inventory.keys.includes(color)) {
    state.inventory.keys.push(color);
    pushEvent(state, { type: 'inventory-changed' });
    showMessage(state, `You picked up a ${color} key.`);
  }
  state.objects = state.objects.filter((o) => o.runtimeId !== obj.runtimeId);
}

function tryOpenDoor(state: EngineState, door: RuntimeObject): boolean {
  const required = (door.properties?.keyColor as string) ?? door.fg;
  if (state.inventory.keys.includes(required)) {
    state.objects = state.objects.filter((o) => o.runtimeId !== door.runtimeId);
    showMessage(state, 'The door opens!');
    return true;
  }
  showMessage(state, "The door is locked.");
  return false;
}

function handlePassage(state: EngineState, obj: RuntimeObject) {
  const target = obj.properties?.targetBoardId as string | undefined;
  if (target && state.project.boards[target]) {
    transitionBoard(state, target, obj.properties?.targetX as number | undefined, obj.properties?.targetY as number | undefined);
  }
}

function transitionBoard(state: EngineState, toBoardId: string, targetX?: number, targetY?: number) {
  const board = state.project.boards[toBoardId];
  if (!board) return;

  const player = findPlayer(state.objects);
  state.boardId = toBoardId;
  state.objects = cloneObjects(board);

  const newPlayer = findPlayer(state.objects);
  if (newPlayer && player) {
    newPlayer.x = targetX ?? newPlayer.x;
    newPlayer.y = targetY ?? newPlayer.y;
  } else if (player) {
    state.objects.push({
      ...player,
      x: targetX ?? 30,
      y: targetY ?? 12,
      runtimeId: rid(),
    });
  }

  pushEvent(state, { type: 'board-transition', toBoardId, x: targetX ?? 0, y: targetY ?? 0 });
}

function checkBoardEdge(state: EngineState, player: RuntimeObject) {
  const board = getCurrentBoard(state);
  const exits = board.exits;

  if (player.x <= 0 && exits.west) {
    transitionBoard(state, exits.west, board.width - 2, player.y);
    return;
  }
  if (player.x >= board.width - 1 && exits.east) {
    transitionBoard(state, exits.east, 1, player.y);
    return;
  }
  if (player.y <= 0 && exits.north) {
    transitionBoard(state, exits.north, player.x, board.height - 2);
    return;
  }
  if (player.y >= board.height - 1 && exits.south) {
    transitionBoard(state, exits.south, player.x, 1);
    return;
  }
}

function tryMovePlayer(state: EngineState, dx: number, dy: number) {
  const player = findPlayer(state.objects);
  if (!player) return;

  const board = getCurrentBoard(state);
  const nx = player.x + dx;
  const ny = player.y + dy;

  if (nx < 0 || ny < 0 || nx >= board.width || ny >= board.height) {
    checkBoardEdge(state, player);
    return;
  }

  const ti = terrainIndex(board.width, nx, ny);
  const terrain = board.terrain[ti];
  if (terrain && isSolidTerrain(terrain.type)) return;

  const target = objectAt(state.objects, nx, ny, player.runtimeId);
  if (target) {
    switch (target.type) {
      case 'sign':
        player.x = nx;
        player.y = ny;
        handleSign(state, target);
        return;
      case 'scroll':
        player.x = nx;
        player.y = ny;
        handleScroll(state, target);
        return;
      case 'key':
        player.x = nx;
        player.y = ny;
        handleKeyPickup(state, target);
        return;
      case 'door':
        if (tryOpenDoor(state, target)) {
          player.x = nx;
          player.y = ny;
        }
        return;
      case 'passage':
        player.x = nx;
        player.y = ny;
        handlePassage(state, target);
        return;
      case 'gem':
        state.inventory.gems++;
        state.inventory.score += 10;
        pushEvent(state, { type: 'inventory-changed' });
        state.objects = state.objects.filter((o) => o.runtimeId !== target.runtimeId);
        player.x = nx;
        player.y = ny;
        return;
      case 'ammo':
        state.inventory.ammo += (target.properties?.amount as number) ?? 5;
        pushEvent(state, { type: 'inventory-changed' });
        state.objects = state.objects.filter((o) => o.runtimeId !== target.runtimeId);
        player.x = nx;
        player.y = ny;
        return;
      case 'health':
        state.inventory.health = Math.min(100, state.inventory.health + 20);
        pushEvent(state, { type: 'inventory-changed' });
        state.objects = state.objects.filter((o) => o.runtimeId !== target.runtimeId);
        player.x = nx;
        player.y = ny;
        return;
      case 'win':
        state.won = true;
        pushEvent(state, { type: 'win' });
        showMessage(state, 'You win!');
        return;
      default:
        if (target.solid) return;
    }
  }

  player.x = nx;
  player.y = ny;
}

export function applyCommand(state: EngineState, command: PlayerCommand): EngineState {
  if (state.gameOver || state.won) return state;

  if (state.activeMessage) {
    if (command.type === 'confirm' || command.type === 'move' || command.type === 'wait') {
      dismissMessage(state);
    }
    return state;
  }

  switch (command.type) {
    case 'move':
      tryMovePlayer(state, command.dx, command.dy);
      break;
    case 'confirm': {
      const player = findPlayer(state.objects);
      if (!player) break;
      for (const obj of state.objects) {
        if (obj.runtimeId === player.runtimeId) continue;
        if (Math.abs(obj.x - player.x) + Math.abs(obj.y - player.y) === 1) {
          if (obj.type === 'sign') handleSign(state, obj);
          else if (obj.type === 'door') tryOpenDoor(state, obj);
        }
      }
      break;
    }
    case 'wait':
      break;
    default:
      break;
  }

  state.tick++;
  return state;
}

function terrainToRenderable(board: TzzBoard): RenderableObject[] {
  const result: RenderableObject[] = [];
  for (let y = 0; y < board.height; y++) {
    for (let x = 0; x < board.width; x++) {
      const cell = board.terrain[terrainIndex(board.width, x, y)];
      const pal = TERRAIN_PALETTE[cell?.type ?? 'floor'] ?? TERRAIN_PALETTE.floor;
      result.push({
        id: `t_${x}_${y}`,
        type: cell?.type ?? 'floor',
        x,
        y,
        glyph: cell?.glyph ?? pal.glyph,
        fg: cell?.fg ?? pal.fg,
        bg: cell?.bg ?? pal.bg,
      });
    }
  }
  return result;
}

export function createSnapshot(state: EngineState): BoardSnapshot {
  const board = getCurrentBoard(state);
  const terrainObjects = terrainToRenderable(board);
  const objectLayer: RenderableObject[] = state.objects.map((o) => ({
    id: o.runtimeId,
    type: o.type,
    x: o.x,
    y: o.y,
    glyph: o.glyph,
    fg: o.fg,
    bg: o.bg,
  }));

  const ui: RuntimeHudState = {
    health: state.inventory.health,
    ammo: state.inventory.ammo,
    gems: state.inventory.gems,
    keys: [...state.inventory.keys],
    score: state.inventory.score,
    message: state.activeMessage ?? undefined,
  };

  return {
    boardId: state.boardId,
    width: board.width,
    height: board.height,
    terrain: board.terrain,
    objects: [...terrainObjects, ...objectLayer],
    ui,
  };
}

export function drainEvents(state: EngineState): RuntimeEvent[] {
  const events = [...state.events];
  state.events = [];
  return events;
}

export function getTickInterval(project: TzzProject): number {
  const profile = getProfile(project.runtimeProfile);
  return 1000 / profile.tickRate;
}
