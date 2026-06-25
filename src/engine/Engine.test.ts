import { describe, it, expect } from 'vitest';
import { createDemoProject } from '@/format/sampleWorld';
import { validateProject } from '@/format/tzzProject';
import { createEngine, applyCommand, createSnapshot } from '@/engine/Engine';

describe('demo project', () => {
  it('validates', () => {
    const project = createDemoProject();
    const result = validateProject(project);
    expect(result.success).toBe(true);
  });

  it('has three boards', () => {
    const project = createDemoProject();
    expect(Object.keys(project.boards)).toHaveLength(3);
  });
});

describe('engine', () => {
  it('creates snapshot', () => {
    const project = createDemoProject();
    const engine = createEngine(project);
    const snap = createSnapshot(engine);
    expect(snap.width).toBe(60);
    expect(snap.height).toBe(25);
    expect(snap.objects.length).toBeGreaterThan(0);
  });

  it('moves player', () => {
    const project = createDemoProject();
    const engine = createEngine(project);
    const before = createSnapshot(engine);
    const playerBefore = before.objects.find((o) => o.type === 'player');
    applyCommand(engine, { type: 'move', dx: 0, dy: -1 });
    const after = createSnapshot(engine);
    const playerAfter = after.objects.find((o) => o.type === 'player');
    expect(playerAfter?.y).toBe((playerBefore?.y ?? 0) - 1);
  });
});
