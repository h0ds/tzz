import { useEffect, useRef, useCallback } from 'react';
import { CanvasRenderer, loadRendererFont } from '@/renderer/CanvasRenderer';
import type { BoardSnapshot } from '@/format/types';
import { colorName } from '@/renderer/Palette';

type BoardCanvasProps = {
  snapshot: BoardSnapshot | null;
  mode: 'play' | 'edit';
  onCellClick?: (x: number, y: number, button: number) => void;
  onCellHover?: (x: number, y: number) => void;
  highlightX?: number;
  highlightY?: number;
  scale?: number;
};

export default function BoardCanvas({
  snapshot,
  mode,
  onCellClick,
  onCellHover,
  highlightX,
  highlightY,
  scale = 2,
}: BoardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);

  useEffect(() => {
    loadRendererFont();
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new CanvasRenderer(canvasRef.current, { scale });
    }
    return () => {
      rendererRef.current?.destroy();
      rendererRef.current = null;
    };
  }, [scale]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer || !snapshot) return;

    const cells = snapshot.objects.map((o) => ({
      x: o.x,
      y: o.y,
      glyph: o.glyph,
      fg: o.fg,
      bg: o.bg,
      blink: o.blink,
    }));

    const highlight =
      highlightX !== undefined && highlightY !== undefined
        ? { x: highlightX, y: highlightY }
        : undefined;

    renderer.drawCells(cells, snapshot.width, snapshot.height, highlight);

    if (snapshot.ui.message) {
      renderer.drawTextBox(snapshot.ui.message, snapshot.width, snapshot.height);
    }
  }, [snapshot, highlightX, highlightY]);

  const cellFromEvent = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!snapshot || !canvasRef.current) return null;
      const rect = canvasRef.current.getBoundingClientRect();
      const cellW = 10 * scale;
      const cellH = 16 * scale;
      const x = Math.floor((e.clientX - rect.left) / cellW);
      const y = Math.floor((e.clientY - rect.top) / cellH);
      if (x < 0 || y < 0 || x >= snapshot.width || y >= snapshot.height) return null;
      return { x, y };
    },
    [snapshot, scale],
  );

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = cellFromEvent(e);
    if (cell && onCellClick) onCellClick(cell.x, cell.y, e.button);
  };

  const handleMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = cellFromEvent(e);
    if (cell && onCellHover) onCellHover(cell.x, cell.y);
  };

  if (!snapshot) {
    return (
      <div style={{ color: colorName('bright-cyan'), padding: 32 }}>
        No board loaded
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        const cell = cellFromEvent(e);
        if (cell && onCellClick) onCellClick(cell.x, cell.y, 2);
      }}
      onMouseMove={mode === 'edit' ? handleMove : undefined}
      style={{ imageRendering: 'pixelated', cursor: mode === 'edit' ? 'crosshair' : 'default' }}
      role="img"
      aria-label={`Game board ${snapshot.boardId}`}
    />
  );
}
