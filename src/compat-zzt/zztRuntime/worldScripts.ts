/**
 * World-wide OOP script index for #bind and scroll/duplicator text.
 */
import type { ZztWorld } from '../parserTypes';
import { createOopRuntime, type OopRuntime } from './oopVm';

export type WorldScriptBank = {
  byName: Map<string, string>;
  byBoardPos: Map<string, string>;
};

export function buildWorldScriptBank(world: ZztWorld): WorldScriptBank {
  const byName = new Map<string, string>();
  const byBoardPos = new Map<string, string>();

  for (let bi = 0; bi < world.boards.length; bi++) {
    const board = world.boards[bi];
    for (const stat of board.stats) {
      if (!stat.code?.trim()) continue;
      const posKey = `${bi}:${stat.x}:${stat.y}`;
      byBoardPos.set(posKey, stat.code);
      const m = stat.code.match(/^@([A-Za-z0-9_]+)/);
      if (m) byName.set(m[1].toLowerCase(), stat.code);
    }
  }

  return { byName, byBoardPos };
}

export function resolveBindCode(bank: WorldScriptBank, label: string): string | null {
  const key = label.replace(/^:/, '').toLowerCase();
  return bank.byName.get(key) ?? null;
}

export function codeToOop(code: string, startIp = 0): OopRuntime | null {
  const trimmed = code.replace(/\r/g, '\n').trim();
  if (!trimmed) return null;
  if (trimmed.includes('@')) return createOopRuntime(trimmed, startIp > 0 ? startIp : 0);
  const text = trimmed.replace(/\|/g, '\n');
  return createOopRuntime(`@scroll\n#end\n:touch\n#say ${text}\n#die\n`, 0);
}

export function statCodeToOop(code: string | undefined, startIp = 0): OopRuntime | null {
  if (!code?.trim()) return null;
  return codeToOop(code, startIp);
}
