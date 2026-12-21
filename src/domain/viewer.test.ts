import { describe, expect, it } from 'vitest';
import { approveRequest, lendDirectly, requestItem } from './transitions';
import { board, unwrap } from './testkit';
import { primaryFor } from './viewer';

/** Regression tests for what the item card offers each person (judge steps 3–8). */
describe('primaryFor — the card action per viewer', () => {
  it('owner of an available item gets "Lend to…"; others get "Request"', () => {
    const { data, a, b, item } = board();
    const it0 = data.items.find((i) => i.id === item)!;
    expect(primaryFor(it0, data.requests, a).kind).toBe('lend');
    expect(primaryFor(it0, data.requests, b).kind).toBe('request');
  });

  it('after B requests: B can cancel, C can still request, owner reviews 1', () => {
    const { data, ctx, a, b, c, item } = board();
    const r = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    const it0 = r.data.items.find((i) => i.id === item)!;
    expect(primaryFor(it0, r.data.requests, b).kind).toBe('cancel');
    expect(primaryFor(it0, r.data.requests, c).kind).toBe('request');
    expect(primaryFor(it0, r.data.requests, a)).toEqual({ kind: 'review', count: 1 });
  });

  it('step 5: once lent, C sees "blocked" (never Request), B sees "borrowing", owner "return"', () => {
    const { data, ctx, a, b, c, item } = board();
    const r = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    const lent = unwrap(approveRequest(r.data, r.id, a, ctx));
    const it0 = lent.data.items.find((i) => i.id === item)!;
    expect(primaryFor(it0, lent.data.requests, c).kind).toBe('blocked');
    expect(primaryFor(it0, lent.data.requests, b).kind).toBe('borrowing');
    expect(primaryFor(it0, lent.data.requests, a).kind).toBe('return');
  });

  it('an overdue loan still blocks requests', () => {
    const { data, ctx, a, b, c, item } = board();
    const lent = unwrap(lendDirectly(data, { itemId: item, borrowerId: b, dueDate: '2026-12-01' }, a, ctx));
    const it0 = lent.data.items.find((i) => i.id === item)!;
    expect(primaryFor(it0, lent.data.requests, c).kind).toBe('blocked');
  });
});
