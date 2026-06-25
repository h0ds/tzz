import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/app/projectStore';
import { generateProjectId, saveProject, saveZztSource } from '@/storage/localProjectStore';
import type { ZztImportReport } from '@/compat-zzt/importMapper';
import type { TzzProject } from '@/format/types';
import ZztWorker from '@/compat-zzt/worker?worker';
import type { WorkerResponse } from '@/compat-zzt/worker';
import { createSnapshot, createEngine } from '@/engine/Engine';
import BoardCanvas from '@/ui/BoardCanvas';

export default function Import() {
  const navigate = useNavigate();
  const { setProject } = useProjectStore();
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ZztImportReport | null>(null);
  const [importedProject, setImportedProject] = useState<TzzProject | null>(null);
  const [zztBuffer, setZztBuffer] = useState<ArrayBuffer | null>(null);
  const [previewBoardId, setPreviewBoardId] = useState<string | null>(null);
  const [opening, setOpening] = useState<'edit' | 'play' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    setError(null);
    setReport(null);
    setImportedProject(null);
    setZztBuffer(null);
    setProgress('Reading file...');

    const buffer = await file.arrayBuffer();
    setZztBuffer(buffer.slice(0));
    const worker = new ZztWorker();

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'import-progress') {
        setProgress(msg.step);
      } else if (msg.type === 'import-complete') {
        setProgress(null);
        setReport(msg.report);
        setImportedProject(msg.project);
        setPreviewBoardId(msg.project.startBoardId);
        worker.terminate();
      } else if (msg.type === 'import-error') {
        setError(msg.message);
        setProgress(null);
        worker.terminate();
      }
    };

    worker.postMessage({ type: 'import-zzt', fileName: file.name, buffer }, [buffer]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const openImported = async (mode: 'edit' | 'play') => {
    if (!importedProject || opening) return;
    setOpening(mode);
    setError(null);
    try {
      const id = generateProjectId();
      // Keep buffer in memory so Play works immediately; persist in background.
      setProject(id, importedProject, zztBuffer);
      navigate(`/${mode}/${id}`);
      void (async () => {
        try {
          if (zztBuffer) await saveZztSource(id, zztBuffer);
          await saveProject(id, importedProject);
        } catch (err) {
          console.error('Background save failed', err);
        }
      })();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open world');
      setOpening(null);
    }
  };

  const previewSnapshot = importedProject && previewBoardId
    ? createSnapshot(createEngine(importedProject, previewBoardId))
    : null;

  return (
    <div className="app-shell">
      <div className="toolbar">
        <h1>TZZ — Import .ZZT</h1>
        <Link to="/"><button>Menu</button></Link>
      </div>

      <div style={{ padding: 16, maxWidth: 900, margin: '0 auto' }}>
        <div
          className={`import-zone ${dragOver ? 'dragover' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
        >
          <p>Drop a .ZZT file here or click to browse</p>
          <p style={{ color: '#aaa', fontSize: '0.85em' }}>
            Classic ZZT worlds will be converted to TZZ format
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".zzt,.ZZT"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
            }}
          />
        </div>

        {progress && <p style={{ color: '#55ffff' }}>Importing: {progress}...</p>}
        {error && <p style={{ color: '#ff5555' }}>Error: {error}</p>}

        {report && (
          <div style={{ marginTop: 24 }}>
            <h2 style={{ color: '#ffff55' }}>{report.worldTitle}</h2>
            <p>
              <span className={`status-badge ${report.compatibilityEstimate}`}>
                {report.compatibilityEstimate}
              </span>
              <span className="status-badge good">visual import</span>
              <span className="status-badge partial">legacy play: ZztEngine</span>
            </p>
            <p>Boards: {report.boardCount} · Objects: {report.objectCount} · Scripts: {report.scriptCount}</p>

            {report.warnings.length > 0 && (
              <ul>
                {report.warnings.map((w, i) => (
                  <li key={i} style={{ color: '#ffff55' }}>{w.message}</li>
                ))}
              </ul>
            )}

            {importedProject && (
              <>
                <p className="panel-title" style={{ marginTop: 16 }}>Board Preview</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  {Object.values(importedProject.boards).map((b) => (
                    <button
                      key={b.id}
                      className={`tool-btn ${previewBoardId === b.id ? 'active' : ''}`}
                      onClick={() => setPreviewBoardId(b.id)}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
                <div className="canvas-area" style={{ minHeight: 300 }}>
                  <BoardCanvas snapshot={previewSnapshot} mode="play" scale={1.5} />
                </div>

                <div style={{ marginTop: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button type="button" disabled={!!opening} onClick={() => openImported('edit')}>
                    {opening === 'edit' ? 'Opening…' : 'Open in Editor'}
                  </button>
                  <button type="button" disabled={!!opening} onClick={() => openImported('play')}>
                    {opening === 'play' ? 'Loading…' : 'Play Legacy'}
                  </button>
                  {opening && <span style={{ color: '#55ffff' }}>Saving world…</span>}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
