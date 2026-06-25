import { create } from 'zustand';

/** 0 = fastest, 8 = slowest, 4 = default (center of F....:....S) */
export type GameSpeed = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

type AppStore = {
  gameSpeed: GameSpeed;
  faster: () => void;
  slower: () => void;
  speedLabel: () => string;
  tickIntervalMs: () => number;
};

const SPEED_TICK_MS = [40, 55, 70, 85, 100, 130, 160, 200, 280] as const;

export const useAppStore = create<AppStore>((set, get) => ({
  gameSpeed: 4,

  faster: () => set((s) => ({ gameSpeed: Math.max(0, s.gameSpeed - 1) as GameSpeed })),
  slower: () => set((s) => ({ gameSpeed: Math.min(8, s.gameSpeed + 1) as GameSpeed })),

  speedLabel: () => {
    const s = get().gameSpeed;
    const marker = s < 4 ? s : s > 4 ? s + 1 : 4;
    let out = '';
    for (let i = 0; i < 9; i++) {
      if (i === 0) out += 'F';
      else if (i === 4) out += ':';
      else if (i === 8) out += 'S';
      else out += i === marker ? '\u25BC' : '.';
    }
    return out;
  },

  tickIntervalMs: () => SPEED_TICK_MS[get().gameSpeed],
}));
