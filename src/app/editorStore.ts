import { create } from 'zustand';
import type { EditorTool } from '@/editor/commands';
import { UndoRedoStack } from '@/editor/commands';

type EditorStore = {
  selectedBoardId: string | null;
  tool: EditorTool;
  terrainBrush: 'floor' | 'wall';
  objectType: string;
  selectedObjectId: string | null;
  cursorX: number;
  cursorY: number;
  undoRedo: UndoRedoStack;
  setBoard: (id: string) => void;
  setTool: (tool: EditorTool) => void;
  setTerrainBrush: (t: 'floor' | 'wall') => void;
  setObjectType: (t: string) => void;
  selectObject: (id: string | null) => void;
  setCursor: (x: number, y: number) => void;
};

export const useEditorStore = create<EditorStore>((set) => ({
  selectedBoardId: null,
  tool: 'brush',
  terrainBrush: 'wall',
  objectType: 'sign',
  selectedObjectId: null,
  cursorX: 0,
  cursorY: 0,
  undoRedo: new UndoRedoStack(),

  setBoard: (id) => set({ selectedBoardId: id, selectedObjectId: null }),
  setTool: (tool) => set({ tool, selectedObjectId: null }),
  setTerrainBrush: (terrainBrush) => set({ terrainBrush }),
  setObjectType: (objectType) => set({ objectType, tool: 'object' }),
  selectObject: (selectedObjectId) => set({ selectedObjectId }),
  setCursor: (cursorX, cursorY) => set({ cursorX, cursorY }),
}));
