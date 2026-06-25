export type RuntimeProfileId = 'tzz-modern' | 'zzt-3.2-compatible';

export type TerrainType =
  | 'floor'
  | 'wall'
  | 'water'
  | 'forest'
  | 'fake-wall'
  | 'breakable-wall';

export type TerrainCell = {
  type: TerrainType;
  glyph?: string;
  fg?: string;
  bg?: string;
};

export type ScriptBlock = {
  language: 'tzz-script' | 'zzt-oop';
  source: string;
};

export type CompatMetadata = {
  sourceFormat?: 'zzt';
  sourceBoardIndex?: number;
  sourceStatIndex?: number;
  sourceElementId?: number;
  sourceColor?: number;
  raw?: Record<string, unknown>;
};

export type TzzObject = {
  id: string;
  type: string;
  x: number;
  y: number;
  glyph: string;
  fg: string;
  bg?: string;
  solid?: boolean;
  pushable?: boolean;
  script?: ScriptBlock;
  properties?: Record<string, unknown>;
  compat?: CompatMetadata;
};

export type BoardExits = Partial<Record<'north' | 'south' | 'east' | 'west', string>>;

export type TzzBoard = {
  id: string;
  name: string;
  width: number;
  height: number;
  terrain: TerrainCell[];
  objects: TzzObject[];
  exits: BoardExits;
  metadata?: Record<string, unknown>;
};

export type ProjectMetadata = {
  author: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  zztGlobals?: import('@/compat-zzt/parserTypes').ZztGlobals;
};

export type ImportMetadata = {
  sourceFormat: 'zzt';
  sourceFileName: string;
  importedAt: string;
  runtimeProfile: 'zzt-3.2-compatible';
};

export type TzzAssets = {
  palettes: Record<string, unknown>;
  tilesets: Record<string, unknown>;
  sounds: Record<string, unknown>;
};

export type TzzProject = {
  format: 'tzz-project';
  version: number;
  title: string;
  runtimeProfile: RuntimeProfileId;
  startBoardId: string;
  boards: Record<string, TzzBoard>;
  assets: TzzAssets;
  metadata: ProjectMetadata;
  import?: ImportMetadata;
};

export type InventoryState = {
  health: number;
  ammo: number;
  gems: number;
  torches: number;
  score: number;
  keys: string[];
};

export type RuntimeHudState = {
  health: number;
  ammo: number;
  gems: number;
  keys: string[];
  score: number;
  message?: string;
};

export type RenderableObject = {
  id: string;
  type: string;
  x: number;
  y: number;
  glyph: string;
  fg: string;
  bg?: string;
  blink?: boolean;
};

export type BoardSnapshot = {
  boardId: string;
  width: number;
  height: number;
  terrain: readonly TerrainCell[];
  objects: readonly RenderableObject[];
  ui: RuntimeHudState;
};

export type RuntimeEvent =
  | { type: 'message'; text: string; speaker?: string }
  | { type: 'sound'; id: string }
  | { type: 'board-transition'; toBoardId: string; x: number; y: number }
  | { type: 'inventory-changed' }
  | { type: 'game-over' }
  | { type: 'win' };

export function terrainIndex(width: number, x: number, y: number): number {
  return y * width + x;
}

export function createEmptyTerrain(width: number, height: number, type: TerrainType = 'floor'): TerrainCell[] {
  return Array.from({ length: width * height }, () => ({ type }));
}

export function createBoard(
  id: string,
  name: string,
  width = 60,
  height = 25,
): TzzBoard {
  return {
    id,
    name,
    width,
    height,
    terrain: createEmptyTerrain(width, height),
    objects: [],
    exits: {},
  };
}
