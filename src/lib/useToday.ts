import { useSyncExternalStore } from 'react';
import { todayLocalISO } from './dates';

/**
 * Today's LOCAL date, shared by every component through one timer. It re-checks every
 * minute, so a loan that becomes overdue at midnight updates without a refresh.
 */
let today = todayLocalISO();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  const next = todayLocalISO();
  if (next !== today) {
    today = next;
    listeners.forEach((l) => l());
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) timer = setInterval(tick, 60_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export function useToday(): string {
  return useSyncExternalStore(subscribe, () => today);
}
