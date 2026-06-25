/** IBM PC CGA/EGA 16-color palette (classic ZZT colors). */
export const ZZT_COLORS: Record<string, string> = {
  black: '#000000',
  blue: '#0000AA',
  green: '#00AA00',
  cyan: '#00AAAA',
  red: '#AA0000',
  magenta: '#AA00AA',
  brown: '#AA5500',
  'light-gray': '#AAAAAA',
  'dark-gray': '#555555',
  'bright-blue': '#5555FF',
  'bright-green': '#55FF55',
  'bright-cyan': '#55FFFF',
  'bright-red': '#FF5555',
  'bright-magenta': '#FF55FF',
  yellow: '#FFFF55',
  white: '#FFFFFF',
};

/** ZZT color byte: low nibble = fg, high nibble = bg */
export function zztColorToFgBg(colorByte: number): { fg: string; bg: string } {
  const fgIndex = colorByte & 0x0f;
  const bgIndex = (colorByte >> 4) & 0x0f;
  const names = [
    'black', 'blue', 'green', 'cyan', 'red', 'magenta', 'brown', 'light-gray',
    'dark-gray', 'bright-blue', 'bright-green', 'bright-cyan', 'bright-red', 'bright-magenta', 'yellow', 'white',
  ];
  return {
    fg: ZZT_COLORS[names[fgIndex] ?? 'white'] ?? '#FFFFFF',
    bg: ZZT_COLORS[names[bgIndex] ?? 'black'] ?? '#000000',
  };
}

export function colorName(name: string): string {
  return ZZT_COLORS[name] ?? name;
}

/** CP437 code point for common ZZT glyphs */
export const ZZT_GLYPHS = {
  player: '\u263A',      // ☺
  ammo: '\u00E4',        // ä
  torch: '\u00A5',       // ¥
  gem: '\u2666',         // ♦
  scroll: '\u00A7',      // §
  door: '\u25CB',        // ○
  key: '\u2640',         // ♀
  passage: '\u2261',     // ≡
  boulder: '\u25A0',     // ■
  wall: '\u2592',        // ▒
  floor: '\u00B7',       // ·
  lion: '\u03A9',        // Ω
  tiger: '\u03C0',       // π
  centipede: '0',
  empty: ' ',
} as const;

export const ZZT_ELEMENT_MAP: Record<number, { type: string; glyph: string; fg: string; bg?: string; solid?: boolean }> = {
  0: { type: 'empty', glyph: ' ', fg: 'black' },
  1: { type: 'edge', glyph: ' ', fg: 'black', solid: true },
  2: { type: 'player', glyph: ZZT_GLYPHS.player, fg: 'yellow' },
  3: { type: 'ammo', glyph: ZZT_GLYPHS.ammo, fg: 'bright-cyan' },
  4: { type: 'torch', glyph: ZZT_GLYPHS.torch, fg: 'yellow' },
  5: { type: 'gem', glyph: ZZT_GLYPHS.gem, fg: 'bright-magenta' },
  6: { type: 'key', glyph: ZZT_GLYPHS.key, fg: 'bright-cyan' },
  7: { type: 'door', glyph: ZZT_GLYPHS.door, fg: 'white' },
  8: { type: 'scroll', glyph: ZZT_GLYPHS.scroll, fg: 'white' },
  9: { type: 'passage', glyph: ZZT_GLYPHS.passage, fg: 'brown' },
  10: { type: 'duplicator', glyph: '\u00B0', fg: 'red' },
  11: { type: 'boulder', glyph: ZZT_GLYPHS.boulder, fg: 'green', solid: true },
  12: { type: 'wall', glyph: ZZT_GLYPHS.wall, fg: 'blue', solid: true },
  13: { type: 'water', glyph: '\u2248', fg: 'blue' },
  14: { type: 'forest', glyph: '\u2660', fg: 'green' },
  15: { type: 'solid', glyph: '\u2592', fg: 'blue', solid: true },
  16: { type: 'fake-wall', glyph: ZZT_GLYPHS.wall, fg: 'blue' },
  17: { type: 'invisible', glyph: ' ', fg: 'black' },
  18: { type: 'blink-wall', glyph: ZZT_GLYPHS.wall, fg: 'blue', solid: true },
  19: { type: 'transporter', glyph: '\u2191', fg: 'cyan' },
  20: { type: 'line', glyph: '\u2500', fg: 'white' },
  21: { type: 'ricochet', glyph: '\u25CF', fg: 'red' },
  22: { type: 'blink', glyph: '\u25CF', fg: 'white' },
  23: { type: 'bear', glyph: '\u03B2', fg: 'red' },
  24: { type: 'ruffian', glyph: '\u00F7', fg: 'bright-red' },
  25: { type: 'object', glyph: '\u00F6', fg: 'white' },
  26: { type: 'slime', glyph: '\u00B1', fg: 'green' },
  27: { type: 'shark', glyph: '\u00BF', fg: 'cyan' },
  28: { type: 'spinning-gun', glyph: '\u00BD', fg: 'cyan' },
  29: { type: 'pusher', glyph: '\u2191', fg: 'bright-blue' },
  30: { type: 'lion', glyph: ZZT_GLYPHS.lion, fg: 'red' },
  31: { type: 'lioness', glyph: ZZT_GLYPHS.lion, fg: 'bright-red' },
  32: { type: 'tiger', glyph: ZZT_GLYPHS.tiger, fg: 'bright-cyan' },
  33: { type: 'bullet', glyph: '\u2022', fg: 'bright-cyan' },
  34: { type: 'star', glyph: '*', fg: 'bright-cyan' },
  35: { type: 'clockwise', glyph: '\u00F7', fg: 'bright-red' },
  36: { type: 'counter', glyph: '\u00F7', fg: 'bright-red' },
  37: { type: 'health', glyph: '\u2665', fg: 'bright-red' },
  38: { type: 'forest', glyph: '\u2660', fg: 'green' },
  39: { type: 'breakable-wall', glyph: ZZT_GLYPHS.wall, fg: 'blue', solid: true },
  40: { type: 'lava', glyph: '\u2591', fg: 'red' },
  41: { type: 'slider', glyph: '\u2192', fg: 'bright-blue' },
  42: { type: 'fake', glyph: ' ', fg: 'black' },
  43: { type: 'blink-text', glyph: '?', fg: 'white' },
  44: { type: 'bank', glyph: '$', fg: 'yellow' },
  45: { type: 'owl', glyph: '\u00A2', fg: 'brown' },
  46: { type: 'python', glyph: '\u00FE', fg: 'green' },
  47: { type: 'centipede', glyph: '0', fg: 'bright-blue' },
  48: { type: 'head', glyph: '0', fg: 'bright-blue' },
  49: { type: 'segment', glyph: '\u2591', fg: 'green' },
  50: { type: 'line', glyph: '\u2500', fg: 'white' },
  51: { type: 'player', glyph: ZZT_GLYPHS.player, fg: 'yellow' },
  52: { type: 'sign', glyph: '!', fg: 'white' },
  53: { type: 'object', glyph: '\u00F6', fg: 'white' },
};

export const TERRAIN_PALETTE: Record<string, { glyph: string; fg: string; bg: string }> = {
  floor: { glyph: ZZT_GLYPHS.floor, fg: 'black', bg: 'blue' },
  wall: { glyph: ZZT_GLYPHS.wall, fg: 'blue', bg: 'black' },
  water: { glyph: '\u2248', fg: 'blue', bg: 'blue' },
  forest: { glyph: '\u2660', fg: 'green', bg: 'blue' },
  'fake-wall': { glyph: ZZT_GLYPHS.wall, fg: 'blue', bg: 'black' },
  'breakable-wall': { glyph: ZZT_GLYPHS.wall, fg: 'blue', bg: 'black' },
};

export const OBJECT_PALETTE: Record<string, { glyph: string; fg: string; bg?: string; solid?: boolean }> = {
  player: { glyph: ZZT_GLYPHS.player, fg: 'yellow' },
  sign: { glyph: '!', fg: 'white' },
  key: { glyph: ZZT_GLYPHS.key, fg: 'bright-cyan' },
  door: { glyph: ZZT_GLYPHS.door, fg: 'white' },
  passage: { glyph: ZZT_GLYPHS.passage, fg: 'brown' },
  scroll: { glyph: ZZT_GLYPHS.scroll, fg: 'white' },
  gem: { glyph: ZZT_GLYPHS.gem, fg: 'bright-magenta' },
  ammo: { glyph: ZZT_GLYPHS.ammo, fg: 'bright-cyan' },
  health: { glyph: '\u2665', fg: 'bright-red' },
  boulder: { glyph: ZZT_GLYPHS.boulder, fg: 'green', solid: true },
  lion: { glyph: ZZT_GLYPHS.lion, fg: 'red' },
  tiger: { glyph: ZZT_GLYPHS.tiger, fg: 'bright-cyan' },
  object: { glyph: '\u00F6', fg: 'white' },
};
