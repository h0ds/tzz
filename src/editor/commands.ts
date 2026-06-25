import type { TzzBoard, TzzObject, TzzProject } from '@/format/types';

export type EditorTool = 'brush' | 'eraser' | 'fill' | 'object' | 'select';

export type EditorCommand =
  | { type: 'set-terrain'; boardId: string; x: number; y: number; terrain: 'floor' | 'wall' }
  | { type: 'fill-terrain'; boardId: string; x: number; y: number; terrain: 'floor' | 'wall' }
  | { type: 'place-object'; boardId: string; object: TzzObject }
  | { type: 'remove-object'; boardId: string; objectId: string }
  | { type: 'move-object'; boardId: string; objectId: string; x: number; y: number }
  | { type: 'update-object'; boardId: string; objectId: string; patch: Partial<TzzObject> }
  | { type: 'add-board'; board: TzzBoard }
  | { type: 'delete-board'; boardId: string }
  | { type: 'rename-board'; boardId: string; name: string }
  | { type: 'set-exit'; boardId: string; direction: 'north' | 'south' | 'east' | 'west'; targetBoardId: string | null };

export function applyCommand(project: TzzProject, command: EditorCommand): TzzProject {
  const boards = { ...project.boards };
  const board = 'boardId' in command ? boards[command.boardId] : undefined;
  if (!board && command.type !== 'add-board') return project;

  switch (command.type) {
    case 'set-terrain': {
      if (!board) return project;
      const b = cloneBoard(board);
      const i = command.y * b.width + command.x;
      b.terrain = [...b.terrain];
      b.terrain[i] = command.terrain === 'wall'
        ? { type: 'wall', glyph: '\u2592', fg: 'blue', bg: 'black' }
        : { type: 'floor', glyph: '\u00B7', fg: 'black', bg: 'blue' };
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'fill-terrain': {
      if (!board) return project;
      const b = cloneBoard(board);
      const target = b.terrain[command.y * b.width + command.x]?.type ?? 'floor';
      const fillType = command.terrain;
      if (target === fillType) return project;
      b.terrain = [...b.terrain];
      floodFill(b, command.x, command.y, target, fillType);
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'place-object': {
      if (!board) return project;
      const b = cloneBoard(board);
      b.objects = b.objects.filter((o) => !(o.type === 'player' && command.object.type === 'player'));
      b.objects = [...b.objects, command.object];
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'remove-object': {
      if (!board) return project;
      const b = cloneBoard(board);
      b.objects = b.objects.filter((o) => o.id !== command.objectId);
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'move-object': {
      if (!board) return project;
      const b = cloneBoard(board);
      b.objects = b.objects.map((o) =>
        o.id === command.objectId ? { ...o, x: command.x, y: command.y } : o,
      );
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'update-object': {
      if (!board) return project;
      const b = cloneBoard(board);
      b.objects = b.objects.map((o) =>
        o.id === command.objectId ? { ...o, ...command.patch } : o,
      );
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'add-board': {
      return {
        ...project,
        boards: { ...boards, [command.board.id]: command.board },
      };
    }
    case 'delete-board': {
      if (Object.keys(boards).length <= 1) return project;
      const next = { ...boards };
      delete next[command.boardId];
      const startBoardId = project.startBoardId === command.boardId
        ? Object.keys(next)[0]
        : project.startBoardId;
      return { ...project, boards: next, startBoardId };
    }
    case 'rename-board': {
      if (!board) return project;
      const b = { ...cloneBoard(board), name: command.name };
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    case 'set-exit': {
      if (!board) return project;
      const b = cloneBoard(board);
      const exits = { ...b.exits };
      if (command.targetBoardId) exits[command.direction] = command.targetBoardId;
      else delete exits[command.direction];
      b.exits = exits;
      return { ...project, boards: { ...boards, [b.id]: b } };
    }
    default:
      return project;
  }
}

function cloneBoard(board: TzzBoard): TzzBoard {
  return {
    ...board,
    terrain: [...board.terrain],
    objects: board.objects.map((o) => ({ ...o })),
    exits: { ...board.exits },
  };
}

function floodFill(board: TzzBoard, x: number, y: number, target: string, fill: 'floor' | 'wall') {
  const stack: [number, number][] = [[x, y]];
  const visited = new Set<string>();

  while (stack.length > 0) {
    const [cx, cy] = stack.pop()!;
    const key = `${cx},${cy}`;
    if (visited.has(key)) continue;
    if (cx < 0 || cy < 0 || cx >= board.width || cy >= board.height) continue;

    const i = cy * board.width + cx;
    if (board.terrain[i]?.type !== target) continue;

    visited.add(key);
    board.terrain[i] = fill === 'wall'
      ? { type: 'wall', glyph: '\u2592', fg: 'blue', bg: 'black' }
      : { type: 'floor', glyph: '\u00B7', fg: 'black', bg: 'blue' };

    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
}

export class UndoRedoStack {
  private undoStack: TzzProject[] = [];
  private redoStack: TzzProject[] = [];

  push(before: TzzProject, after: TzzProject) {
    this.undoStack.push(structuredClone(before));
    this.redoStack = [];
    return after;
  }

  undo(current: TzzProject): TzzProject | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(structuredClone(current));
    return structuredClone(prev);
  }

  redo(current: TzzProject): TzzProject | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(structuredClone(current));
    return structuredClone(next);
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
  }

  get canUndo() {
    return this.undoStack.length > 0;
  }

  get canRedo() {
    return this.redoStack.length > 0;
  }
}
