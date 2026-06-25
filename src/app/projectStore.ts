import { create } from 'zustand';
import type { TzzProject } from '@/format/types';
import { createDemoProject, createEmptyProject } from '@/format/sampleWorld';
import { generateProjectId, loadProject, loadZztSource, saveProject } from '@/storage/localProjectStore';

type ProjectStore = {
  projectId: string | null;
  project: TzzProject | null;
  zztBuffer: ArrayBuffer | null;
  dirty: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  loadDemo: () => string;
  newProject: (title?: string) => string;
  setProject: (id: string, project: TzzProject, zztBuffer?: ArrayBuffer | null) => void;
  updateProject: (project: TzzProject, markDirty?: boolean) => void;
  save: () => Promise<void>;
  openById: (id: string) => Promise<boolean>;
};

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projectId: null,
  project: null,
  zztBuffer: null,
  dirty: false,
  saveStatus: 'idle',

  loadDemo: () => {
    const project = createDemoProject();
    const id = generateProjectId();
    set({ projectId: id, project, zztBuffer: null, dirty: true, saveStatus: 'idle' });
    return id;
  },

  newProject: (title) => {
    const project = createEmptyProject(title);
    const id = generateProjectId();
    set({ projectId: id, project, zztBuffer: null, dirty: true, saveStatus: 'idle' });
    return id;
  },

  setProject: (id, project, zztBuffer = null) => {
    set({ projectId: id, project, zztBuffer, dirty: false, saveStatus: 'idle' });
  },

  updateProject: (project, markDirty = true) => {
    set({
      project: {
        ...project,
        metadata: {
          ...project.metadata,
          updatedAt: new Date().toISOString(),
        },
      },
      dirty: markDirty ? true : get().dirty,
    });
  },

  save: async () => {
    const { projectId, project } = get();
    if (!projectId || !project) return;
    set({ saveStatus: 'saving' });
    try {
      await saveProject(projectId, project);
      set({ dirty: false, saveStatus: 'saved' });
      setTimeout(() => set({ saveStatus: 'idle' }), 2000);
    } catch {
      set({ saveStatus: 'error' });
    }
  },

  openById: async (id) => {
    const stored = await loadProject(id);
    if (!stored) return false;
    const zztBuffer = await loadZztSource(id);
    set({ projectId: id, project: stored.project, zztBuffer, dirty: false, saveStatus: 'idle' });
    return true;
  },
}));
