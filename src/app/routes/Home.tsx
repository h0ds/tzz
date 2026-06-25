import { Link, useNavigate } from 'react-router-dom';
import { useCallback, useEffect } from 'react';
import { useProjectStore } from '@/app/projectStore';
import { useAppStore } from '@/app/appStore';
import { useMenuKeyboard } from '@/ui/useMenuKeyboard';
import { ZZT_GLYPHS } from '@/renderer/Palette';

export default function Home() {
  const navigate = useNavigate();
  const { loadDemo, newProject, projectId, project } = useProjectStore();
  const { speedLabel } = useAppStore();

  useEffect(() => {
    if (!project) loadDemo();
  }, [project, loadDemo]);

  const pid = projectId ?? 'demo';

  const goPlay = useCallback(() => navigate(`/play/${pid}`), [navigate, pid]);
  const goEdit = useCallback(() => navigate(`/edit/${pid}`), [navigate, pid]);
  const goWorlds = useCallback(() => navigate('/projects'), [navigate]);
  const goImport = useCallback(() => navigate('/import'), [navigate]);
  const goNew = useCallback(() => {
    const id = newProject('New World');
    navigate(`/edit/${id}`);
  }, [newProject, navigate]);

  useMenuKeyboard({
    play: goPlay,
    edit: goEdit,
    worlds: goWorlds,
    importZzt: goImport,
    newWorld: goNew,
  });

  return (
    <div className="title-screen">
      <div className="title-main">
        <div className="title-logo">
          ╔═══╗<br />
          ║TZZ║<br />
          ╚═══╝
        </div>
        <div className="title-banner">
          Game World #1: {project?.title ?? 'Town of TZZ'}
          {project?.runtimeProfile === 'zzt-3.2-compatible' && (
            <span className="status-badge partial" style={{ marginLeft: 8 }}>ZZT import</span>
          )}
        </div>

        <div className="title-previews">
          <div className="preview-box yellow">
            <div>Centipedes</div>
            <div style={{ fontSize: '1.4em' }}>0{'\u2591'.repeat(3)}</div>
          </div>
          <div className="preview-box magenta">
            <div>Lions</div>
            <div style={{ fontSize: '1.4em' }}>{ZZT_GLYPHS.lion.repeat(3)}</div>
          </div>
          <div className="preview-box red">
            <div>Tigers</div>
            <div style={{ fontSize: '1.4em' }}>{ZZT_GLYPHS.tiger.repeat(3)}</div>
          </div>
          <div className="preview-box green">
            <div>..Others</div>
            <div style={{ fontSize: '1.4em' }}>
              {'\u2660'}{ZZT_GLYPHS.player}{'\u266B'}{'\u00F6'}
            </div>
          </div>
        </div>

        <div className="legend-box">
          <div className="legend-title">An Epic Browser Production</div>
          <div className="legend-items">
            <span>{ZZT_GLYPHS.ammo} Ammunition</span>
            <span>{ZZT_GLYPHS.torch} Torch</span>
            <span>{ZZT_GLYPHS.gem} Gem</span>
            <span>{ZZT_GLYPHS.scroll} Scroll</span>
            <span>{ZZT_GLYPHS.door} Door</span>
            <span>{ZZT_GLYPHS.key} Key</span>
            <span>{ZZT_GLYPHS.passage} Passage</span>
            <span>{ZZT_GLYPHS.boulder} Boulder</span>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: '24px', color: '#aaa' }}>
          {project?.import
            ? 'Imported ZZT world — press P to play or E to edit boards'
            : 'Build weird tile worlds in your browser'}
        </p>
      </div>

      <div className="title-sidebar">
        <div className="panel-title" style={{ textAlign: 'center', fontSize: '1.2em' }}>TZZ</div>
        <p style={{ margin: '8px 0', color: '#aaa' }}>Pick a command:</p>

        <Link to={`/play/${pid}`} className="menu-item">
          <span className="menu-key">P</span> Play
        </Link>
        <Link to={`/edit/${pid}`} className="menu-item">
          <span className="menu-key">E</span> Board Editor
        </Link>
        <Link to="/projects" className="menu-item">
          <span className="menu-key">W</span> Worlds
        </Link>
        <Link to="/import" className="menu-item">
          <span className="menu-key">I</span> Import .ZZT
        </Link>
        <button type="button" className="menu-item" onClick={goNew} style={{ background: 'none', border: 'none', width: '100%', font: 'inherit', color: 'inherit' }}>
          <span className="menu-key">N</span> New World
        </button>
        <div className="menu-item" style={{ opacity: 0.5 }}>
          <span className="menu-key">H</span> High Scores
        </div>
        <div className="menu-item" style={{ opacity: 0.5 }}>
          <span className="menu-key">A</span> About
        </div>

        <div style={{ marginTop: '24px' }}>
          <div style={{ color: '#aaa', marginBottom: '4px' }}>Game speed: (F faster / S slower)</div>
          <div aria-live="polite">{speedLabel()}</div>
        </div>
      </div>
    </div>
  );
}
