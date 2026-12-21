import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ID } from '../domain/types';
import { playDing } from '../lib/sound';

/**
 * Notifications for lending events: a slip on screen + a soft ding for whoever is acting,
 * and a per-user bell list. Kept apart from the board store so domain data stays untouched.
 */

export type NoticeKind = 'request' | 'approved' | 'declined' | 'lent' | 'returned' | 'nudge';

/** A bell entry meant for one user, written in their voice ("… your request …"). */
export interface Notice {
  id: string;
  kind: NoticeKind;
  to: ID;
  text: string;
  itemId?: ID;
  at: string;
}

/** An on-screen slip for the person acting right now. */
export interface Slip {
  id: number;
  kind: NoticeKind;
  text: string;
  action?: { label: string; run: () => void };
}

interface NotifyState {
  notices: Notice[];
  /** Per-user ISO timestamp of when they last opened the bell. */
  lastRead: Record<ID, string>;
  muted: boolean;
  slips: Slip[];
  toggleMute: () => void;
  markRead: (userId: ID) => void;
  dismissSlip: (id: number) => void;
}

const MAX_NOTICES = 80;
let nextSlipId = 1;
let nextNoticeId = 1;

export const useNotify = create<NotifyState>()(
  persist(
    (set) => ({
      notices: [],
      lastRead: {},
      muted: false,
      slips: [],
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      markRead: (userId) => set((s) => ({ lastRead: { ...s.lastRead, [userId]: new Date().toISOString() } })),
      dismissSlip: (id) => set((s) => ({ slips: s.slips.filter((x) => x.id !== id) })),
    }),
    {
      name: 'borrowboard:notify',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ notices: s.notices, lastRead: s.lastRead, muted: s.muted }),
    },
  ),
);

interface NotifyInput {
  kind: NoticeKind;
  /** Slip text for the person acting now. */
  slip: string;
  action?: Slip['action'];
  itemId?: ID;
  /** Bell entries for the people the event is meant for. */
  notes: { to: ID; text: string }[];
}

/** Show a slip, play the ding (unless muted) and drop bell entries for each recipient. */
export function notify({ kind, slip, action, itemId, notes }: NotifyInput): void {
  const at = new Date().toISOString();
  const fresh: Notice[] = notes.map((n) => ({ id: `${Date.now()}-${nextNoticeId++}`, kind, to: n.to, text: n.text, itemId, at }));
  useNotify.setState((s) => ({
    slips: [...s.slips, { id: nextSlipId++, kind, text: slip, action }].slice(-3),
    notices: [...fresh, ...s.notices].slice(0, MAX_NOTICES),
  }));
  if (!useNotify.getState().muted) playDing();
}
