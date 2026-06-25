import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useProjectStore } from '@/app/projectStore';
import { useEditorStore } from '@/app/editorStore';
import { applyCommand, type EditorCommand } from '@/editor/commands';
import { createSnapshot } from '@/engine/Engine';
import { createEngine } from '@/engine/Engine';
import BoardCanvas from '@/ui/BoardCanvas';
import { OBJECT_PALETTE, TERRAIN_PALETTE } from '@/renderer/Palette';
import { downloadProjectJson } from '@/format/tzzProject';
import { createBoard } from '@/format/types';
import { generateProjectId, loadZztSource } from '@/storage/localProjectStore';
import { parseZzt } from '@/compat-zzt/parser';
import { boardIdToZztIndex, zztPreviewSnapshot } from '@/compat-zzt/zztRuntime/zztPreview';

export default function Edit() {
  const { projectId: routeId } = useParams();
  const navigate = useNavigate();
  const { project, projectId, zztBuffer, updateProject, save, dirty, saveStatus, openById, loadDemo } = useProjectStore();
  const {
    selectedBoardId,
    tool,
    terrainBrush,
    objectType,
    selectedObjectId,
    cursorX,
    cursorY,
    undoRedo,
    setBoard,
    setTool,
    setTerrainBrush,
    setObjectType,
    selectObject,
    setCursor,
  } = useEditorStore();

  const [editorZztBuf, setEditorZztBuf] = useState<ArrayBuffer | null>(zztBuffer);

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
    if (!projectId) return;
    let cancelled = false;
    (async () => {
      const buf = zztBuffer ?? await loadZztSource(projectId);
      if (!cancelled) setEditorZztBuf(buf);
    })();
    return () => { cancelled = true; };
  }, [projectId, zztBuffer]);

  useEffect(() => {
    if (!project) return;
    if (!selectedBoardId || !project.boards[selectedBoardId]) {
      setBoard(project.startBoardId);
    }
  }, [project, selectedBoardId, setBoard]);

  const board = project && selectedBoardId ? project.boards[selectedBoardId] : null;

  const editSnapshot = useMemo(() => {
    if (!project || !selectedBoardId) return null;
    const board = project.boards[selectedBoardId];
    if (!board) return null;

    if (project.runtimeProfile === 'zzt-3.2-compatible' && editorZztBuf) {
      try {
        const world = parseZzt(editorZztBuf);
        return zztPreviewSnapshot(world, boardIdToZztIndex(selectedBoardId));
      } catch {
        // fall through to TZZ board snapshot
      }
    }

    const fakeProject = {
      format: 'tzz-project' as const,
      version: 1,
      title: '',
      runtimeProfile: 'tzz-modern' as const,
      startBoardId: board.id,
      boards: { [board.id]: board },
      assets: { palettes: {}, tilesets: {}, sounds: {} },
      metadata: { author: '', description: '', createdAt: '', updatedAt: '' },
    };
    return createSnapshot(createEngine(fakeProject, board.id));
  }, [project, selectedBoardId, editorZztBuf]);

  const runCommand = useCallback(
    (cmd: EditorCommand) => {
      if (!project) return;
      const before = structuredClone(project);
      const after = applyCommand(project, cmd);
      undoRedo.push(before, after);
      updateProject(after);
    },
    [project, undoRedo, updateProject],
  );

  const handleCellClick = useCallback(
    (x: number, y: number, button: number) => {
      if (!project || !selectedBoardId || !board) return;
      setCursor(x, y);

      if (button === 2 || tool === 'eraser') {
        const obj = board.objects.find((o) => o.x === x && o.y === y);
        if (obj) {
          runCommand({ type: 'remove-object', boardId: selectedBoardId, objectId: obj.id });
        } else {
          runCommand({ type: 'set-terrain', boardId: selectedBoardId, x, y, terrain: 'floor' });
        }
        return;
      }

      if (tool === 'brush') {
        runCommand({ type: 'set-terrain', boardId: selectedBoardId, x, y, terrain: terrainBrush });
      } else if (tool === 'fill') {
        runCommand({ type: 'fill-terrain', boardId: selectedBoardId, x, y, terrain: terrainBrush });
      } else if (tool === 'object') {
        const pal = OBJECT_PALETTE[objectType] ?? OBJECT_PALETTE.object;
        const existing = board.objects.find((o) => o.x === x && o.y === y);
        if (existing) {
          selectObject(existing.id);
          return;
        }
        runCommand({
          type: 'place-object',
          boardId: selectedBoardId,
          object: {
            id: `obj_${Date.now()}`,
            type: objectType,
            x,
            y,
            glyph: pal.glyph,
            fg: pal.fg,
            bg: pal.bg,
            solid: pal.solid,
            script: objectType === 'sign' ? { language: 'tzz-script', source: '@text Hello!' } : undefined,
            properties: objectType === 'key' ? { color: pal.fg } : objectType === 'door' ? { keyColor: pal.fg } : undefined,
          },
        });
      } else if (tool === 'select') {
        const obj = board.objects.find((o) => o.x === x && o.y === y);
        selectObject(obj?.id ?? null);
      }
    },
    [project, selectedBoardId, board, tool, terrainBrush, objectType, runCommand, setCursor, selectObject],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        if (project) {
          const prev = undoRedo.undo(project);
          if (prev) updateProject(prev, false);
        }
      }
      if (e.ctrlKey && e.key === 'y') {
        e.preventDefault();
        if (project) {
          const next = undoRedo.redo(project);
          if (next) updateProject(next, false);
        }
      }
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        save();
      }
      if (e.key === 'p' || e.key === 'P') {
        const pid = projectId ?? routeId ?? generateProjectId();
        navigate(`/play/${pid}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, undoRedo, updateProject, save, navigate, projectId, routeId]);

  const selectedObject = board?.objects.find((o) => o.id === selectedObjectId);
  const pid = projectId ?? routeId ?? generateProjectId();

  const addBoard = () => {
    if (!project) return;
    const id = `board_${Date.now().toString(36)}`;
    const newBoard = createBoard(id, `Board ${Object.keys(project.boards).length + 1}`);
    runCommand({ type: 'add-board', board: newBoard });
    setBoard(id);
  };

  return (
    <div className="app-shell">
      <div className="toolbar">
        <h1>TZZ — Editor</h1>
        {project?.runtimeProfile === 'zzt-3.2-compatible' && (
          <span className="status-badge partial">ZZT world</span>
        )}
        <button className={tool === 'brush' ? 'active' : ''} onClick={() => setTool('brush')}>Brush (B)</button>
        <button className={tool === 'fill' ? 'active' : ''} onClick={() => setTool('fill')}>Fill (F)</button>
        <button className={tool === 'eraser' ? 'active' : ''} onClick={() => setTool('eraser')}>Eraser</button>
        <button className={tool === 'object' ? 'active' : ''} onClick={() => setTool('object')}>Objects</button>
        <button onClick={() => navigate(`/play/${pid}`)}>▶ Play (P)</button>
        <button onClick={() => save()} disabled={saveStatus === 'saving'}>
          {saveStatus === 'saving' ? 'Saving...' : dirty ? 'Save *' : 'Save'}
        </button>
        <button onClick={() => project && downloadProjectJson(project)}>Export</button>
        <Link to="/import"><button>Import ZZT</button></Link>
        <Link to="/"><button>Menu</button></Link>
      </div>

      <div className="main-layout">
        <div className="sidebar">
          <p className="panel-title">Boards</p>
          {project && Object.values(project.boards).map((b) => (
            <button
              key={b.id}
              className={`board-list-item ${b.id === selectedBoardId ? 'active' : ''}`}
              onClick={() => setBoard(b.id)}
            >
              {b.name}
            </button>
          ))}
          <button className="tool-btn" onClick={addBoard} style={{ width: '100%', marginTop: 8 }}>+ Add Board</button>

          <p className="panel-title" style={{ marginTop: 16 }}>Terrain</p>
          <div className="tool-grid">
            <button
              className={`tool-btn ${terrainBrush === 'wall' ? 'active' : ''}`}
              onClick={() => { setTerrainBrush('wall'); setTool('brush'); }}
            >
              {TERRAIN_PALETTE.wall.glyph} Wall
            </button>
            <button
              className={`tool-btn ${terrainBrush === 'floor' ? 'active' : ''}`}
              onClick={() => { setTerrainBrush('floor'); setTool('brush'); }}
            >
              {TERRAIN_PALETTE.floor.glyph} Floor
            </button>
          </div>

          <p className="panel-title">Objects</p>
          <div className="palette-grid">
            {Object.entries(OBJECT_PALETTE).map(([type, pal]) => (
              <button
                key={type}
                className={`palette-item ${objectType === type ? 'active' : ''}`}
                onClick={() => setObjectType(type)}
                title={type}
              >
                <span style={{ color: `var(--fg)` }}>{pal.glyph}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="canvas-area">
          {project?.runtimeProfile === 'zzt-3.2-compatible' && !editorZztBuf && (
            <p style={{ color: '#ffff55', position: 'absolute', top: 8, left: 8, zIndex: 1 }}>
              Re-import .ZZT to enable full board preview
            </p>
          )}
          <BoardCanvas
            snapshot={editSnapshot}
            mode="edit"
            onCellClick={handleCellClick}
            onCellHover={setCursor}
            highlightX={cursorX}
            highlightY={cursorY}
          />
        </div>

        <div className="sidebar sidebar-right">
          <p className="panel-title">Inspector</p>
          <div className="inspector-field">
            <label>Cursor</label>
            <span>{cursorX}, {cursorY}</span>
          </div>
          {selectedObject ? (
            <>
              <div className="inspector-field">
                <label>Type</label>
                <span>{selectedObject.type}</span>
              </div>
              <div className="inspector-field">
                <label>Position</label>
                <span>{selectedObject.x}, {selectedObject.y}</span>
              </div>
              <div className="inspector-field">
                <label>Script</label>
                <textarea
                  value={selectedObject.script?.source ?? ''}
                  onChange={(e) => {
                    if (!selectedBoardId) return;
                    runCommand({
                      type: 'update-object',
                      boardId: selectedBoardId,
                      objectId: selectedObject.id,
                      patch: {
                        script: { language: 'tzz-script', source: e.target.value },
                      },
                    });
                  }}
                />
              </div>
              <button
                className="tool-btn"
                style={{ width: '100%', marginTop: 8 }}
                onClick={() => {
                  if (!selectedBoardId) return;
                  runCommand({ type: 'remove-object', boardId: selectedBoardId, objectId: selectedObject.id });
                  selectObject(null);
                }}
              >
                Delete Object
              </button>
            </>
          ) : (
            <p style={{ color: '#aaa', fontSize: '0.85em' }}>
              Click an object to inspect. Left-click to paint/place. Right-click to erase.
            </p>
          )}

          {board && (
            <>
              <p className="panel-title" style={{ marginTop: 16 }}>Board Exits</p>
              {(['north', 'south', 'east', 'west'] as const).map((dir) => (
                <div className="inspector-field" key={dir}>
                  <label>{dir}</label>
                  <select
                    value={board.exits[dir] ?? ''}
                    onChange={(e) => {
                      if (!selectedBoardId) return;
                      runCommand({
                        type: 'set-exit',
                        boardId: selectedBoardId,
                        direction: dir,
                        targetBoardId: e.target.value || null,
                      });
                    }}
                  >
                    <option value="">— none —</option>
                    {project && Object.values(project.boards)
                      .filter((b) => b.id !== selectedBoardId)
                      .map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                  </select>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
