import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useProjectStore } from '@/app/projectStore';
import { useAppStore } from '@/app/appStore';
import type { PlayerCommand } from '@/engine/Engine';
import {
  createGameEngine,
  createGameEngineFromZztBuffer,
  applyGameCommand,
  tickGame,
  gameSnapshot,
  drainGameEvents,
  getGameTickInterval,
  type GameEngine,
} from '@/engine/gameEngine';
import BoardCanvas from '@/ui/BoardCanvas';
import TouchControls from '@/ui/TouchControls';
import { generateProjectId, loadZztSource } from '@/storage/localProjectStore';

export default function Play() {
  const { projectId: routeId } = useParams();
  const navigate = useNavigate();
  const { project, projectId, zztBuffer, openById, loadDemo } = useProjectStore();
  const tickIntervalMs = useAppStore((s) => s.tickIntervalMs());
  const engineRef = useRef<GameEngine | null>(null);
  const lastDir = useRef({ dx: 0, dy: -1 });
  const [snapshot, setSnapshot] = useState(() =>
    project ? gameSnapshot(createGameEngine(project)) : null,
  );
  const [legacyMode, setLegacyMode] = useState(false);
  const [engineReady, setEngineReady] = useState(false);
  const keysHeld = useRef(new Set<string>());

  useEffect(() => {
    (async () => {
      if (routeId && routeId !== projectId) {
        const ok = await openById(routeId);
        if (!ok) loadDemo();
      } else if (!project) {
        loadDemo();
      }
    })();
  }, [routeId, projectId, project, openById, loadDemo]);

  useEffect(() => {
    if (!project || !projectId) return;
    let cancelled = false;
    setEngineReady(false);
    (async () => {
      const buf = zztBuffer ?? await loadZztSource(projectId);
      if (cancelled) return;
      engineRef.current = buf && project.runtimeProfile === 'zzt-3.2-compatible'
        ? createGameEngineFromZztBuffer(project, buf)
        : createGameEngine(project);
      setLegacyMode(project.runtimeProfile === 'zzt-3.2-compatible');
      setSnapshot(gameSnapshot(engineRef.current));
      setEngineReady(true);
    })();
    return () => { cancelled = true; };
  }, [project, projectId, zztBuffer]);

  const refresh = useCallback(() => {
    if (!engineRef.current) return;
    setSnapshot(gameSnapshot(engineRef.current));
  }, []);

  const dispatch = useCallback((cmd: PlayerCommand) => {
    if (!engineRef.current) return;
    applyGameCommand(engineRef.current, cmd);
    drainGameEvents(engineRef.current);
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();

      // On title screen S/F are menu speed — in play, S is south unless shift
      if (keysHeld.current.has(e.key)) return;
      keysHeld.current.add(e.key);

      let cmd: PlayerCommand | null = null;
      const shift = e.shiftKey;

      switch (key) {
        case 'arrowup':
        case 'w':
          cmd = shift ? { type: 'shoot', dx: 0, dy: -1 } : { type: 'move', dx: 0, dy: -1 };
          break;
        case 'arrowdown':
        case 's':
          cmd = shift ? { type: 'shoot', dx: 0, dy: 1 } : { type: 'move', dx: 0, dy: 1 };
          break;
        case 'arrowleft':
        case 'a':
          cmd = shift ? { type: 'shoot', dx: -1, dy: 0 } : { type: 'move', dx: -1, dy: 0 };
          break;
        case 'arrowright':
        case 'd':
          cmd = shift ? { type: 'shoot', dx: 1, dy: 0 } : { type: 'move', dx: 1, dy: 0 };
          break;
        case 'f':
          cmd = { type: 'shoot', dx: lastDir.current.dx, dy: lastDir.current.dy };
          break;
        case 't':
          cmd = { type: 'use-torch' };
          break;
        case ' ':
        case 'enter':
          cmd = { type: 'confirm' };
          break;
        case 'escape':
          navigate('/');
          return;
      }

      if (cmd) {
        e.preventDefault();
        if (cmd.type === 'move') lastDir.current = { dx: cmd.dx, dy: cmd.dy };
        dispatch(cmd);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysHeld.current.delete(e.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [dispatch, navigate]);

  // Legacy ZZT object cycle tick loop
  useEffect(() => {
    if (!project || !legacyMode) return;
    const interval = getGameTickInterval(project, tickIntervalMs);
    const id = window.setInterval(() => {
      if (!engineRef.current) return;
      tickGame(engineRef.current);
      drainGameEvents(engineRef.current);
      refresh();
    }, interval);
    return () => clearInterval(id);
  }, [project, legacyMode, tickIntervalMs, refresh]);

  const pid = projectId ?? routeId ?? generateProjectId();

  return (
    <div className="app-shell">
      <div className="toolbar">
        <h1>TZZ — Play</h1>
        <span style={{ color: '#aaa' }}>{project?.title}</span>
        {legacyMode && <span className="status-badge partial">ZZT legacy</span>}
        <Link to={`/edit/${pid}`}><button>Edit</button></Link>
        <Link to="/"><button>Menu</button></Link>
      </div>

      <div className="canvas-area">
        {!engineReady && (
          <p style={{ color: '#55ffff', padding: 16 }}>Loading world…</p>
        )}
        <BoardCanvas snapshot={snapshot} mode="play" />
        <TouchControls
          onMove={(dx, dy) => dispatch({ type: 'move', dx, dy })}
          onConfirm={() => dispatch({ type: 'confirm' })}
        />
      </div>

      {snapshot && (
        <div className="hud-bar" role="status" aria-live="polite">
          <div className="hud-stat">Health: <span>{snapshot.ui.health}</span></div>
          <div className="hud-stat">Ammo: <span>{snapshot.ui.ammo}</span></div>
          <div className="hud-stat">Gems: <span>{snapshot.ui.gems}</span></div>
          <div className="hud-stat">Keys: <span>{snapshot.ui.keys.length}</span></div>
          <div className="hud-stat">Score: <span>{snapshot.ui.score}</span></div>
        </div>
      )}
    </div>
  );
}
