import { Monitor, Moon, Sun } from 'lucide-react';
import { usePreferences, type Theme } from '../../store/preferences';

const order: Theme[] = ['light', 'dark', 'system'];
const meta = {
  light: { icon: Sun, label: 'Light theme' },
  dark: { icon: Moon, label: 'Dark theme' },
  system: { icon: Monitor, label: 'System theme' },
};

export function ThemeToggle() {
  const theme = usePreferences((s) => s.theme);
  const setTheme = usePreferences((s) => s.setTheme);
  const next = order[(order.indexOf(theme) + 1) % order.length];
  const { icon: Icon, label } = meta[theme];
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-fg"
      aria-label={`${label}. Switch to ${meta[next].label.toLowerCase()}`}
      title={`${label} — click for ${meta[next].label.toLowerCase()}`}
    >
      <Icon className="size-[18px]" aria-hidden />
    </button>
  );
}
