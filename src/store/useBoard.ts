import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { todayLocalISO } from '../lib/dates';
import * as T from '../domain/transitions';
import type { BoardData, Ctx, ID, User } from '../domain/types';
import { createSeed } from './seed';

export const STORAGE_KEY = 'borrowboard:v1';
const STORAGE_VERSION = 1;

export type ActionResult = { ok: true; id: ID } | { ok: false; reason: string };

/** crypto.randomUUID only exists in secure contexts; fall back for http://<LAN-IP> testing on phones. */
function newId(): ID {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function makeCtx(): Ctx {
  return { now: new Date().toISOString(), today: todayLocalISO(), newId };
}

interface BoardState extends BoardData {
  currentUserId: ID;
  setCurrentUser: (id: ID) => void;
  addUser: (input: T.UserInput) => ActionResult;
  addItem: (input: T.ItemInput) => ActionResult;
  editItem: (itemId: ID, input: T.ItemInput) => ActionResult;
  deleteItem: (itemId: ID) => ActionResult;
  requestItem: (input: Omit<T.RequestInput, 'borrowerId'>) => ActionResult;
  approveRequest: (requestId: ID) => ActionResult;
  declineRequest: (requestId: ID, reason?: string) => ActionResult;
  cancelRequest: (requestId: ID) => ActionResult;
  markReturned: (itemId: ID) => ActionResult;
  lendDirectly: (input: T.LendInput) => ActionResult;
  resetDemo: () => void;
}

type Persisted = BoardData & { currentUserId: ID };

const dataOf = (s: BoardData): BoardData => ({
  users: s.users,
  items: s.items,
  requests: s.requests,
  waitlist: s.waitlist,
  activity: s.activity,
});

const pickPersisted = (s: Persisted): Persisted => ({ ...dataOf(s), currentUserId: s.currentUserId });

function isPersistedBoard(value: unknown): value is Persisted {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.users) &&
    v.users.length > 0 &&
    Array.isArray(v.items) &&
    Array.isArray(v.requests) &&
    Array.isArray(v.waitlist) &&
    Array.isArray(v.activity) &&
    typeof v.currentUserId === 'string'
  );
}

/** Keeps the acting user valid (e.g. after a reset or a corrupt save). */
function validUserId(users: User[], id: ID): ID {
  return users.some((u) => u.id === id) ? id : (users[0]?.id ?? '');
}

export const useBoard = create<BoardState>()(
  persist<BoardState, [], [], Persisted>(
    (set, get) => {
      /** Runs a pure transition against current state; commits only on success. */
      const commit = (run: (data: BoardData) => T.Outcome): ActionResult => {
        const outcome = run(get());
        if (!outcome.ok) return outcome;
        set(outcome.data);
        return { ok: true, id: outcome.id };
      };
      const actor = () => get().currentUserId;

      return {
        ...createSeed(makeCtx()),
        setCurrentUser: (id) => set((s) => ({ currentUserId: validUserId(s.users, id) })),
        addUser: (input) => {
          const result = commit((d) => T.addUser(d, input, makeCtx()));
          if (result.ok) set({ currentUserId: result.id });
          return result;
        },
        addItem: (input) => commit((d) => T.addItem(d, input, makeCtx())),
        editItem: (itemId, input) => commit((d) => T.editItem(d, itemId, actor(), input, makeCtx())),
        deleteItem: (itemId) => commit((d) => T.deleteItem(d, itemId, actor())),
        requestItem: (input) =>
          commit((d) => T.requestItem(d, { ...input, borrowerId: actor() }, makeCtx())),
        approveRequest: (requestId) =>
          commit((d) => T.approveRequest(d, requestId, actor(), makeCtx())),
        declineRequest: (requestId, reason) =>
          commit((d) => T.declineRequest(d, requestId, actor(), reason, makeCtx())),
        cancelRequest: (requestId) => commit((d) => T.cancelRequest(d, requestId, actor(), makeCtx())),
        markReturned: (itemId) => commit((d) => T.markReturned(d, itemId, actor(), makeCtx())),
        lendDirectly: (input) => commit((d) => T.lendDirectly(d, input, actor(), makeCtx())),
        resetDemo: () => set(createSeed(makeCtx())),
      };
    },
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: pickPersisted,
      // Only v1 exists. Anything older or unrecognised is replaced by fresh demo data.
      migrate: (persisted, version) =>
        version === STORAGE_VERSION && isPersistedBoard(persisted)
          ? persisted
          : createSeed(makeCtx()),
      // Never trust storage blindly: a corrupt save falls back to the seed instead of crashing.
      merge: (persisted, current) => {
        if (!isPersistedBoard(persisted)) return current;
        return {
          ...current,
          ...pickPersisted(persisted),
          currentUserId: validUserId(persisted.users, persisted.currentUserId),
        };
      },
    },
  ),
);

/**
 * Cross-tab sync: when another tab saves, adopt its data but keep this tab's acting user.
 * Skips when data is unchanged, so two tabs can't ping-pong writes.
 */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const incoming: unknown = (JSON.parse(e.newValue) as { state?: unknown }).state;
      if (!isPersistedBoard(incoming)) return;
      const current = useBoard.getState();
      if (JSON.stringify(dataOf(incoming)) === JSON.stringify(dataOf(current))) return;
      useBoard.setState({
        ...dataOf(incoming),
        currentUserId: validUserId(incoming.users, current.currentUserId),
      });
    } catch {
      // Ignore malformed writes from other tabs.
    }
  });
}
