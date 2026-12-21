/** Test helpers: a fixed clock and a tiny board built through real transitions. */
import type { BoardData, Ctx, ID } from './types';
import { addItem, addUser, type Outcome } from './transitions';

export const TODAY = '2026-12-21';

export function fixedCtx(today = TODAY): Ctx {
  let n = 0;
  return { now: `${today}T07:00:00.000Z`, today, newId: () => `id-${++n}` };
}

export function unwrap(outcome: Outcome): { data: BoardData; id: ID } {
  if (!outcome.ok) throw new Error(`Expected ok, got: ${outcome.reason}`);
  return outcome;
}

/** Users A (owner), B and C, plus one item "Test Calculator" owned by A. */
export function board() {
  const ctx = fixedCtx();
  let data: BoardData = { users: [], items: [], requests: [], waitlist: [], activity: [] };
  const step = (o: Outcome) => {
    const r = unwrap(o);
    data = r.data;
    return r.id;
  };
  const a = step(addUser(data, { name: 'Judge A' }, ctx));
  const b = step(addUser(data, { name: 'Judge B' }, ctx));
  const c = step(addUser(data, { name: 'Judge C' }, ctx));
  const item = step(addItem(data, { name: 'Test Calculator', category: 'Electronics', ownerId: a }, ctx));
  return { data, ctx, a, b, c, item };
}
