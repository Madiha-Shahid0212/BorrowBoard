import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'borrowboard:theme';
const listeners = new Set<() => void>();

function stored(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

export const getTheme = (): Theme => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

function apply(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1C1815' : '#F5EFE6');
  listeners.forEach((l) => l());
}

/** The user's explicit choice; saved so it wins over the system setting from now on. */
export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage blocked: the choice still applies for this visit.
  }
  apply(theme);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Until the user picks one, follow the system setting live.
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystem = () => {
    if (!stored()) apply(mq.matches ? 'dark' : 'light');
  };
  mq.addEventListener('change', onSystem);
  return () => {
    listeners.delete(listener);
    mq.removeEventListener('change', onSystem);
  };
}

export const useTheme = (): Theme => useSyncExternalStore(subscribe, getTheme, () => 'light');
