import { Moon, Sun } from 'lucide-react';
import { setTheme, useTheme } from '../lib/theme';

/** Sun/moon switch between the light and dark ledger. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useTheme();
  const dark = theme === 'dark';
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={dark}
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className={`inline-flex size-11 items-center justify-center rounded text-ink-soft transition-colors duration-150 hover:bg-sand hover:text-ink md:size-10 ${className}`}
    >
      {dark ? <Sun aria-hidden size={18} strokeWidth={1.75} /> : <Moon aria-hidden size={18} strokeWidth={1.75} />}
    </button>
  );
}
