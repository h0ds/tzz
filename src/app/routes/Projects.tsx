import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listProjects, deleteProject, saveProject, generateProjectId, type StoredProject } from '@/storage/localProjectStore';
import { useProjectStore } from '@/app/projectStore';
import { parseProjectJson } from '@/format/tzzProject';
import type { TzzProject } from '@/format/types';

export default function Projects() {
  const navigate = useNavigate();
  const { newProject, setProject, loadDemo } = useProjectStore();
  const [projects, setProjects] = useState<StoredProject[]>([]);

  const refresh = async () => {
    const list = await listProjects();
    setProjects(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleNew = () => {
    const id = newProject('New World');
    navigate(`/edit/${id}`);
  };

  const handleOpen = (p: StoredProject) => {
    setProject(p.id, p.project);
    navigate(`/edit/${p.id}`);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this project?')) {
      await deleteProject(id);
      refresh();
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const result = parseProjectJson(reader.result as string);
      if (!result.success) {
        alert('Invalid .tzz.json file');
        return;
      }
      const id = generateProjectId();
      await saveProject(id, result.data as TzzProject);
      setProject(id, result.data as TzzProject);
      navigate(`/edit/${id}`);
    };
    reader.readAsText(file);
  };

  return (
    <div className="app-shell">
      <div className="toolbar">
        <h1>TZZ — Worlds</h1>
        <button onClick={handleNew}>New World</button>
        <button onClick={() => { const id = loadDemo(); navigate(`/edit/${id}`); }}>Demo World</button>
        <label className="btn">
          Import .tzz.json
          <input type="file" accept=".json,.tzz.json" style={{ display: 'none' }} onChange={handleImportJson} />
        </label>
        <Link to="/import"><button>Import .ZZT</button></Link>
        <Link to="/"><button>Menu</button></Link>
      </div>

      <div style={{ padding: 16, maxWidth: 700 }}>
        {projects.length === 0 ? (
          <p style={{ color: '#aaa' }}>
            No saved projects yet. Create a new world or play the demo!
          </p>
        ) : (
          projects.map((p) => (
            <div key={p.id} className="project-card" onClick={() => handleOpen(p)}>
              <strong style={{ color: '#ffff55' }}>{p.project.title}</strong>
              <div style={{ fontSize: '0.85em', color: '#aaa', marginTop: 4 }}>
                {Object.keys(p.project.boards).length} boards · {p.project.runtimeProfile}
                {p.project.import && ' · imported from ZZT'}
              </div>
              <div style={{ fontSize: '0.8em', color: '#555' }}>
                Updated {new Date(p.updatedAt).toLocaleString()}
              </div>
              <button
                style={{ marginTop: 8, fontSize: '0.8em' }}
                onClick={(e) => handleDelete(p.id, e)}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
