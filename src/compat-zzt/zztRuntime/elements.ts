/** ZZT 3.2 element helpers for runtime parity */
export const E_EMPTY = 0;
export const E_EDGE = 1;
export const E_PLAYER = 2;
export const E_AMMO = 3;
export const E_TORCH = 4;
export const E_GEM = 5;
export const E_KEY = 6;
export const E_DOOR = 7;
export const E_SCROLL = 8;
export const E_PASSAGE = 9;
export const E_DUPLICATOR = 10;
export const E_BOULDER = 11;
export const E_WALL = 12;
export const E_WATER = 13;
export const E_FOREST = 14;
export const E_SOLID = 15;
export const E_FAKE = 16;
export const E_INVISIBLE = 17;
export const E_BLINK = 18;
export const E_TRANSPORTER = 19;
export const E_LINE = 20;
export const E_RICOCHET = 21;
export const E_BLINK_DOT = 22;
export const E_BEAR = 23;
export const E_RUFFIAN = 24;
export const E_OBJECT = 25;
export const E_SLIME = 26;
export const E_SHARK = 27;
export const E_SPIN_GUN = 28;
export const E_PUSHER = 29;
export const E_LION = 30;
export const E_LIONESS = 31;
export const E_TIGER = 32;
export const E_BULLET = 33;
export const E_STAR = 34;
export const E_CLOCKWISE = 35;
export const E_COUNTER = 36;
export const E_HEALTH = 37;
export const E_BLINK_TEXT = 43;
export const E_BREAKABLE = 39;
export const E_SIGN = 52;

const SOLID = new Set([
  E_EDGE, E_WALL, E_SOLID, E_BLINK, E_BOULDER, E_BREAKABLE,
]);

const ITEMS = new Set([E_AMMO, E_TORCH, E_GEM, E_KEY, E_HEALTH]);

export function isSolidElement(id: number): boolean {
  return SOLID.has(id);
}

export function isItemElement(id: number): boolean {
  return ITEMS.has(id);
}

export function isActorElement(id: number): boolean {
  return id >= E_PLAYER && id !== E_EDGE && !isItemElement(id) && id !== E_DOOR && id !== E_PASSAGE;
}

export function tileIndex(x: number, y: number): number {
  return y * 60 + x;
}
