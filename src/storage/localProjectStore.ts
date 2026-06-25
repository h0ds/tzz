import type { TzzProject } from '@/format/types';
import { validateProject } from '@/format/tzzProject';

const DB_NAME = 'tzz-projects';
const DB_VERSION = 2;
const STORE_NAME = 'projects';
const ZZT_STORE = 'zzt-sources';

export type StoredProject = {
  id: string;
  project: TzzProject;
  updatedAt: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(ZZT_STORE)) {
        db.createObjectStore(ZZT_STORE);
      }
      // v1 → v2: add zzt-sources store
      void event;
    };
  });
}

export async function listProjects(): Promise<StoredProject[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as StoredProject[]);
    req.onerror = () => reject(req.error);
  });
}

export async function saveProject(id: string, project: TzzProject): Promise<void> {
  const validation = validateProject(project);
  if (!validation.success) {
    throw new Error('Invalid project data');
  }

  const validated = validation.data as TzzProject;
  const db = await openDb();
  const record: StoredProject = {
    id,
    project: {
      ...validated,
      metadata: {
        ...validated.metadata,
        updatedAt: new Date().toISOString(),
      },
    },
    updatedAt: new Date().toISOString(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function loadProject(id: string): Promise<StoredProject | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => resolve((req.result as StoredProject) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteProject(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function generateProjectId(): string {
  return `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function saveZztSource(projectId: string, buffer: ArrayBuffer): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ZZT_STORE, 'readwrite');
    const store = tx.objectStore(ZZT_STORE);
    const req = store.put(buffer, projectId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function loadZztSource(projectId: string): Promise<ArrayBuffer | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ZZT_STORE, 'readonly');
    const store = tx.objectStore(ZZT_STORE);
    const req = store.get(projectId);
    req.onsuccess = () => resolve((req.result as ArrayBuffer) ?? null);
    req.onerror = () => reject(req.error);
  });
}
