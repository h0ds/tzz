import { colorName } from './Palette';

export type RenderOptions = {
  cellWidth: number;
  cellHeight: number;
  scale: number;
  showGrid?: boolean;
  fontFamily?: string;
};

const DEFAULT_OPTIONS: RenderOptions = {
  cellWidth: 10,
  cellHeight: 16,
  scale: 2,
  fontFamily: '"Perfect DOS VGA 437", "VT323", "Courier New", monospace',
};

let fontLoaded = false;

export async function loadRendererFont(): Promise<void> {
  if (fontLoaded) return;
  try {
    const face = new FontFace(
      'Perfect DOS VGA 437',
      'url(/fonts/PerfectDOSVGA437.ttf)',
    );
    await face.load();
    document.fonts.add(face);
    fontLoaded = true;
  } catch {
    fontLoaded = true;
  }
}

export type DrawCell = {
  x: number;
  y: number;
  glyph: string;
  fg: string;
  bg?: string;
  blink?: boolean;
};

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private options: RenderOptions;
  private blinkOn = true;
  private blinkTimer: number | null = null;

  constructor(canvas: HTMLCanvasElement, options: Partial<RenderOptions> = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2d context');
    this.ctx = ctx;
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.startBlink();
  }

  private startBlink() {
    if (this.blinkTimer !== null) return;
    this.blinkTimer = window.setInterval(() => {
      this.blinkOn = !this.blinkOn;
    }, 500);
  }

  destroy() {
    if (this.blinkTimer !== null) {
      clearInterval(this.blinkTimer);
      this.blinkTimer = null;
    }
  }

  resize(width: number, height: number) {
    const { cellWidth, cellHeight, scale } = this.options;
    const w = width * cellWidth * scale;
    const h = height * cellHeight * scale;
    const canvas = this.ctx.canvas;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  clear(bg = '#0000AA') {
    const { canvas } = this.ctx;
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  drawCells(cells: DrawCell[], boardWidth: number, boardHeight: number, highlight?: { x: number; y: number }) {
    this.resize(boardWidth, boardHeight);
    this.clear('#0000AA');

    const { cellWidth, cellHeight, scale, fontFamily } = this.options;
    const cw = cellWidth * scale;
    const ch = cellHeight * scale;
    const fontSize = Math.floor(ch * 0.85);

    this.ctx.font = `${fontSize}px ${fontFamily}`;
    this.ctx.textBaseline = 'top';
    this.ctx.textAlign = 'left';

    for (const cell of cells) {
      if (cell.blink && !this.blinkOn) continue;

      const px = cell.x * cw;
      const py = cell.y * ch;

      if (cell.bg) {
        this.ctx.fillStyle = colorName(cell.bg);
        this.ctx.fillRect(px, py, cw, ch);
      }

      this.ctx.fillStyle = colorName(cell.fg);
      this.ctx.fillText(cell.glyph || ' ', px + scale, py + scale * 0.5);
    }

    if (highlight) {
      const hx = highlight.x * cw;
      const hy = highlight.y * ch;
      this.ctx.strokeStyle = 'rgba(255, 255, 85, 0.6)';
      this.ctx.lineWidth = 2;
      this.ctx.strokeRect(hx + 1, hy + 1, cw - 2, ch - 2);
    }
  }

  drawTextBox(text: string, boardWidth: number, boardHeight: number) {
    const { cellWidth, cellHeight, scale, fontFamily } = this.options;
    const cw = cellWidth * scale;
    const ch = cellHeight * scale;
    const fontSize = Math.floor(ch * 0.85);

    const lines = wrapText(text, boardWidth - 6);
    const boxH = (lines.length + 2) * ch;
    const boxY = boardHeight * ch - boxH - ch;
    const boxX = cw * 2;

    this.ctx.fillStyle = colorName('blue');
    this.ctx.fillRect(boxX, boxY, (boardWidth - 4) * cw, boxH);

    this.ctx.strokeStyle = colorName('white');
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(boxX, boxY, (boardWidth - 4) * cw, boxH);

    this.ctx.font = `${fontSize}px ${fontFamily}`;
    this.ctx.fillStyle = colorName('white');
    this.ctx.textBaseline = 'top';

    lines.forEach((line, i) => {
      this.ctx.fillText(line, boxX + cw, boxY + ch * (i + 1));
    });

    this.ctx.fillStyle = colorName('bright-cyan');
    this.ctx.fillText('Press Enter or move to continue...', boxX + cw, boxY + boxH - ch);
  }
}

function wrapText(text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (test.length > maxWidth) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}
