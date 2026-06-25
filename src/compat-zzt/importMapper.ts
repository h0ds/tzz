import type { TzzBoard, TzzObject, TzzProject } from '@/format/types';
import { createEmptyTerrain, terrainIndex } from '@/format/types';
import { ZZT_ELEMENT_MAP } from '@/renderer/Palette';
import { parseZzt, type ZztBoard, type ZztStatElement, type ZztTile, type ZztWorld } from './parser';

const FG_NAMES = [
  'black', 'blue', 'green', 'cyan', 'red', 'magenta', 'brown', 'light-gray',
  'dark-gray', 'bright-blue', 'bright-green', 'bright-cyan', 'bright-red', 'bright-magenta', 'yellow', 'white',
];

export type ImportWarning = {
  code: string;
  message: string;
  boardIndex?: number;
};

export type ZztImportReport = {
  sourceFileName: string;
  importedAt: string;
  worldTitle: string;
  boardCount: number;
  objectCount: number;
  scriptCount: number;
  warnings: ImportWarning[];
  compatibilityEstimate: 'excellent' | 'good' | 'partial' | 'broken';
};

function tileToTerrain(tile: ZztTile): { type: string; glyph: string; fg: string; bg: string } {
  const mapping = ZZT_ELEMENT_MAP[tile.elementId];
  const fgName = FG_NAMES[tile.color & 0x0f] ?? 'white';
  const bgName = FG_NAMES[(tile.color >> 4) & 0x0f] ?? 'black';

  if (!mapping) {
    return { type: 'floor', glyph: '?', fg: fgName, bg: bgName };
  }

  if (mapping.type === 'wall' || mapping.type === 'solid' || mapping.type === 'breakable-wall') {
    return { type: 'wall', glyph: mapping.glyph, fg: fgName, bg: bgName };
  }

  // Render all ZZT elements on the terrain layer for editor / import preview.
  return {
    type: mapping.type === 'empty' ? 'floor' : 'floor',
    glyph: mapping.glyph || '\u00B7',
    fg: fgName,
    bg: bgName,
  };
}

function statToObject(stat: ZztStatElement, board: ZztBoard, boardIndex: number): TzzObject | null {
  const isPlayerStat = stat.index === 0;
  const tileIdx = stat.y * board.width + stat.x;
  const surface = board.tiles[tileIdx] ?? stat.underTile;
  const elementId = isPlayerStat ? 2 : (surface.elementId || stat.underTile.elementId);
  const color = isPlayerStat ? 0x1f : (surface.elementId ? surface.color : stat.underTile.color);
  const mapping = ZZT_ELEMENT_MAP[elementId];
  const fgName = FG_NAMES[color & 0x0f] ?? 'white';

  let type = isPlayerStat ? 'player' : (mapping?.type ?? 'object');
  if (stat.code?.includes('#char')) {
    type = 'object';
  }

  if (type === 'empty' || type === 'edge') return null;

  const id = `zzt_obj_${boardIndex}_${stat.index}`;

  const obj: TzzObject = {
    id,
    type: normalizeObjectType(type),
    x: stat.x,
    y: stat.y,
    glyph: mapping?.glyph ?? '\u00F6',
    fg: fgName,
    solid: mapping?.solid,
    compat: {
      sourceFormat: 'zzt',
      sourceBoardIndex: boardIndex,
      sourceStatIndex: stat.index,
      sourceElementId: elementId,
      sourceColor: color,
      raw: {
        cycle: stat.cycle,
        stepX: stat.stepX,
        stepY: stat.stepY,
        p1: stat.p1,
        p2: stat.p2,
        p3: stat.p3,
        follower: stat.follower,
        leader: stat.leader,
        currentInstruction: stat.currentInstruction ?? 0,
        codeLength: stat.codeLength ?? 0,
      },
    },
  };

  if (stat.code) {
    obj.script = { language: 'zzt-oop', source: stat.code };
  }

  if (type === 'key') {
    obj.properties = { color: fgName };
  }
  if (type === 'door') {
    obj.properties = { keyColor: fgName };
    obj.solid = true;
  }

  return obj;
}

function normalizeObjectType(type: string): string {
  const map: Record<string, string> = {
    player: 'player',
    object: 'object',
    sign: 'sign',
    scroll: 'scroll',
    key: 'key',
    door: 'door',
    passage: 'passage',
    gem: 'gem',
    ammo: 'ammo',
    health: 'health',
    boulder: 'boulder',
    lion: 'lion',
    tiger: 'tiger',
  };
  return map[type] ?? type;
}

function boardExitId(value: number, boardCount: number): string | undefined {
  if (value < 0 || value >= boardCount) return undefined;
  return `zzt_board_${String(value).padStart(3, '0')}`;
}

function mapBoard(zztBoard: ZztBoard, boardIndex: number, allBoards: ZztBoard[]): TzzBoard {
  const id = `zzt_board_${String(boardIndex).padStart(3, '0')}`;
  const terrain = createEmptyTerrain(60, 25, 'floor');
  const objects: TzzObject[] = [];
  const placedStats = new Set<string>();

  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 60; x++) {
      const i = y * 60 + x;
      const tile = zztBoard.tiles[i];
      const cell = tileToTerrain(tile);
      terrain[terrainIndex(60, x, y)] = {
        type: cell.type as 'floor' | 'wall',
        glyph: cell.glyph,
        fg: cell.fg,
        bg: cell.bg,
      };
    }
  }

  // Stats are the authoritative object layer for ZZT boards.
  // Tile-grid creatures/items are rendered from terrain + ZztEngine at play time.

  for (const stat of zztBoard.stats) {
    const key = `${stat.x},${stat.y}`;
    if (placedStats.has(key)) continue;
    const obj = statToObject(stat, zztBoard, boardIndex);
    if (obj) {
      objects.push(obj);
      placedStats.add(key);
    }
  }

  const exits: TzzBoard['exits'] = {};
  const n = boardExitId(zztBoard.exitNorth, allBoards.length);
  const s = boardExitId(zztBoard.exitSouth, allBoards.length);
  const e = boardExitId(zztBoard.exitEast, allBoards.length);
  const w = boardExitId(zztBoard.exitWest, allBoards.length);
  if (n) exits.north = n;
  if (s) exits.south = s;
  if (e) exits.east = e;
  if (w) exits.west = w;

  return {
    id,
    name: zztBoard.name || `Board ${boardIndex + 1}`,
    width: 60,
    height: 25,
    terrain,
    objects,
    exits,
    metadata: { zztMessage: zztBoard.message },
  };
}

export function mapZztToProject(world: ZztWorld, fileName: string): { project: TzzProject; report: ZztImportReport } {
  const warnings: ImportWarning[] = [];
  const boards: Record<string, TzzBoard> = {};
  let objectCount = 0;
  let scriptCount = 0;

  for (let i = 0; i < world.boards.length; i++) {
    const board = mapBoard(world.boards[i], i, world.boards);
    boards[board.id] = board;
    objectCount += board.objects.length;
    scriptCount += board.objects.filter((o) => o.script).length;
  }

  if (world.boardCount === 0) {
    warnings.push({ code: 'NO_BOARDS', message: 'World contains no boards.' });
  }

  const timestamp = new Date().toISOString();

  const startBoard = world.globals?.playerBoard ?? 0;
  const startBoardId = `zzt_board_${String(Math.min(startBoard, world.boardCount - 1)).padStart(3, '0')}`;

  const project: TzzProject = {
    format: 'tzz-project',
    version: 1,
    title: world.title || fileName.replace(/\.zzt$/i, ''),
    runtimeProfile: 'zzt-3.2-compatible',
    startBoardId,
    boards,
    assets: { palettes: {}, tilesets: {}, sounds: {} },
    metadata: {
      author: 'Imported from ZZT',
      description: `Imported from ${fileName} (${world.format} format)`,
      createdAt: timestamp,
      updatedAt: timestamp,
      zztGlobals: world.globals,
    },
    import: {
      sourceFormat: 'zzt',
      sourceFileName: fileName,
      importedAt: timestamp,
      runtimeProfile: 'zzt-3.2-compatible',
    },
  };

  const report: ZztImportReport = {
    sourceFileName: fileName,
    importedAt: timestamp,
    worldTitle: world.title,
    boardCount: world.boardCount,
    objectCount,
    scriptCount,
    warnings,
    compatibilityEstimate: world.format === 'save' ? 'partial' : scriptCount > 0 ? 'partial' : 'good',
  };

  return { project, report };
}

export function importZzt(buffer: ArrayBuffer, fileName: string) {
  const world = parseZzt(buffer);
  return mapZztToProject(world, fileName);
}
