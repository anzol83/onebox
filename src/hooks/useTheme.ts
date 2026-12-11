import { useEffect } from 'react';
import { usePreferences } from '../store/preferences';

/** Applies the theme preference to <html> and follows the OS setting when "system". */
export function useApplyTheme() {
  const theme = usePreferences((s) => s.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}
