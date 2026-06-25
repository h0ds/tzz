type TouchControlsProps = {
  onMove: (dx: number, dy: number) => void;
  onConfirm: () => void;
};

export default function TouchControls({ onMove, onConfirm }: TouchControlsProps) {
  return (
    <div className="touch-controls" aria-label="Touch controls">
      <div className="touch-dpad">
        <div />
        <button className="touch-btn" onPointerDown={() => onMove(0, -1)} aria-label="Up">▲</button>
        <div />
        <button className="touch-btn" onPointerDown={() => onMove(-1, 0)} aria-label="Left">◀</button>
        <button className="touch-btn" onPointerDown={() => onConfirm()} aria-label="Wait">●</button>
        <button className="touch-btn" onPointerDown={() => onMove(1, 0)} aria-label="Right">▶</button>
        <div />
        <button className="touch-btn" onPointerDown={() => onMove(0, 1)} aria-label="Down">▼</button>
        <div />
      </div>
      <div className="touch-actions">
        <button className="touch-btn" style={{ width: 48, height: 48 }} onPointerDown={onConfirm} aria-label="Interact">
          ↵
        </button>
      </div>
    </div>
  );
}
