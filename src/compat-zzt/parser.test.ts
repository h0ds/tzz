import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseZzt } from './parser';
import { mapZztToProject } from './importMapper';
import { buildMinimalZztWorld, buildTownStyleWorld } from './fixtures';
import { parseOop } from './oopParser';
import { createOopRuntime, jumpToLabel, runOopUntilBlock } from './zztRuntime/oopVm';
import { createLegacyEngine, legacyApplyCommand, legacyCreateSnapshot } from '@/engine/LegacyEngine';

const FIXTURE_DIR = resolve(__dirname, '../../zzt_worlds_1991/files');

describe('ZZT parser', () => {
  it('parses generated minimal world', () => {
    const buf = buildMinimalZztWorld();
    const world = parseZzt(buf);
    expect(world.title).toBe('Test World');
    expect(world.boardCount).toBe(1);
    expect(world.boards[0].tiles).toHaveLength(1500);
    expect(world.boards[0].stats).toHaveLength(2);
    expect(world.boards[0].stats[1].code).toContain('@sign');
  });

  it('maps to TZZ project with legacy profile', () => {
    const buf = buildMinimalZztWorld();
    const world = parseZzt(buf);
    const { project, report } = mapZztToProject(world, 'test.zzt');
    expect(project.runtimeProfile).toBe('zzt-3.2-compatible');
    expect(report.boardCount).toBe(1);
    expect(project.boards.zzt_board_000.objects.some((o) => o.script?.language === 'zzt-oop')).toBe(true);
  });

  it('parses town-style fixture', () => {
    const world = parseZzt(buildTownStyleWorld());
    expect(world.title).toBe('Town of ZZT');
    expect(world.boards[0].name).toBe('Town');
  });
});

describe('ZZT-OOP', () => {
  it('parses labels and commands', () => {
    const prog = parseOop('@guard\n#end\n:touch\n#say Hi\n#end\n');
    expect(prog.objectName).toBe('guard');
    expect(prog.labelIndex.has('touch')).toBe(true);
  });

  it('runs #say and stops', () => {
    const prog = parseOop('@obj\n#end\n:touch\n#say Hello\n#end\n');
    const rt = createOopRuntime('@obj\n#end\n:touch\n#say Hello\n#end\n');
    jumpToLabel(rt, 'touch');
    const result = runOopUntilBlock(rt, {
      flags: {},
      flagStrings: [],
      inventory: { health: 100, ammo: 0, gems: 0, torches: 0, keys: Array(7).fill(false) },
      boardWidth: 60,
      boardHeight: 25,
      isBlocked: () => false,
      isWater: () => false,
      isForest: () => false,
      getElementAt: () => 0,
      x: 0,
      y: 0,
      stepX: 0,
      stepY: 0,
      p1: 0,
      p2: 0,
      p3: 0,
      cycle: 1,
      elementId: 52,
      color: 0,
      objectName: 'obj',
    });
    expect(result.status).toBe('say');
    if (result.status === 'say') expect(result.text).toBe('Hello');
  });
});

describe('legacy engine with imported world', () => {
  it('plays sign touch via OOP', () => {
    const world = parseZzt(buildMinimalZztWorld());
    const { project } = mapZztToProject(world, 'test.zzt');
    const engine = createLegacyEngine(project);
    const player = engine.entities.find((e) => e.type === 'player');
    const sign = engine.entities.find((e) => e.type === 'sign');
    if (!player || !sign) {
      // Add player if not in fixture stats
      engine.entities.push({
        id: 'p',
        type: 'player',
        x: sign?.x ?? 30,
        y: (sign?.y ?? 12) + 1,
        glyph: '\u263A',
        fg: 'yellow',
        runtimeId: 'p1',
        statIndex: 99,
        cycle: 1,
        stepX: 0,
        stepY: 0,
        p1: 0,
        p2: 0,
        p3: 0,
        elementId: 2,
        colorByte: 0,
        underTile: { elementId: 0, color: 0 },
        oop: null,
        walkDx: 0,
        walkDy: 0,
        dead: false,
        locked: false,
      });
    }
    const p = engine.entities.find((e) => e.type === 'player')!;
    const s = engine.entities.find((e) => e.type === 'sign')!;
    p.x = s.x;
    p.y = s.y + 1;
    legacyApplyCommand(engine, { type: 'move', dx: 0, dy: -1 });
    const snap = legacyCreateSnapshot(engine);
    expect(snap.ui.message ?? engine.messageQueue[0]).toContain('Hello');
  });
});

describe('zzt_worlds_1991 collection', () => {
  function findZztFiles(dir: string): string[] {
    if (!existsSync(dir)) return [];
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) out.push(...findZztFiles(full));
      else if (/\.zzt$/i.test(entry.name)) out.push(full);
    }
    return out;
  }

  const files = findZztFiles(FIXTURE_DIR);

  if (files.length === 0) {
    it.skip('no .ZZT files in zzt_worlds_1991/files — drop worlds there to test', () => {});
  } else {
    for (const file of files) {
      const base = file.split(/[/\\]/).pop() ?? file;
      it(`parses ${base}`, () => {
        const buf = readFileSync(file).buffer;
        const world = parseZzt(buf);
        expect(world.boardCount).toBeGreaterThan(0);
        expect(world.boards.length).toBe(world.boardCount);
        for (const board of world.boards) {
          expect(board.tiles).toHaveLength(1500);
        }
        const { project, report } = mapZztToProject(world, base);
        expect(project.runtimeProfile).toBe('zzt-3.2-compatible');
        expect(report.boardCount).toBe(world.boardCount);
      });
    }
  }
});
