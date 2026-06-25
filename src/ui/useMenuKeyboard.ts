import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/app/appStore';

type MenuAction = {
  play: () => void;
  edit: () => void;
  worlds: () => void;
  importZzt: () => void;
  newWorld: () => void;
};

export function useMenuKeyboard(actions: MenuAction) {
  const navigate = useNavigate();
  const { faster, slower } = useAppStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      const key = e.key.toLowerCase();
      let handled = true;

      switch (key) {
        case 'p':
          actions.play();
          break;
        case 'e':
          actions.edit();
          break;
        case 'w':
          actions.worlds();
          break;
        case 'i':
          actions.importZzt();
          break;
        case 'n':
          actions.newWorld();
          break;
        case 'f':
          faster();
          break;
        case 's':
          slower();
          break;
        case 'q':
          navigate('/');
          break;
        default:
          handled = false;
      }

      if (handled) e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actions, faster, slower, navigate]);
}
