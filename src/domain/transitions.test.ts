import { describe, expect, it } from 'vitest';
import { deriveItemStatus, getActiveLoan, isOverdue } from './rules';
import {
  addItem,
  approveRequest,
  cancelRequest,
  declineRequest,
  deleteItem,
  editItem,
  lendDirectly,
  markReturned,
  requestItem,
} from './transitions';
import { board, fixedCtx, TODAY, unwrap } from './testkit';
import { createSeed } from '../store/seed';

describe('approve', () => {
  it('auto-declines every other pending request with "Lent to {name}"', () => {
    const { data, ctx, a, b, c, item } = board();
    const rb = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    const rc = unwrap(requestItem(rb.data, { itemId: item, borrowerId: c, dueDate: '2026-12-26' }, ctx));
    const done = unwrap(approveRequest(rc.data, rb.id, a, ctx));
    const other = done.data.requests.find((r) => r.id === rc.id);
    expect(other?.status).toBe('declined');
    expect(other?.declineReason).toBe('Lent to Judge');
    expect(approveRequest(done.data, rc.id, a, ctx).ok).toBe(false);
  });

  it('only the owner can approve or decline', () => {
    const { data, ctx, b, c, item } = board();
    const rb = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    expect(approveRequest(rb.data, rb.id, c, ctx).ok).toBe(false);
    expect(approveRequest(rb.data, rb.id, b, ctx).ok).toBe(false);
    expect(declineRequest(rb.data, rb.id, b, undefined, ctx).ok).toBe(false);
  });
});

describe('cancel', () => {
  it('borrower only, pending only', () => {
    const { data, ctx, a, b, item } = board();
    const rb = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    expect(cancelRequest(rb.data, rb.id, a, ctx).ok).toBe(false);
    const cancelled = unwrap(cancelRequest(rb.data, rb.id, b, ctx));
    expect(deriveItemStatus(item, cancelled.data.requests, TODAY)).toBe('available');
    expect(cancelRequest(cancelled.data, rb.id, b, ctx).ok).toBe(false);
  });
});

describe('return (judge step 8)', () => {
  it('owner marks returned → item available, loan becomes history', () => {
    const { data, ctx, a, b, item } = board();
    const lent = unwrap(lendDirectly(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, a, ctx));
    expect(markReturned(lent.data, item, b, ctx).ok).toBe(false);
    const back = unwrap(markReturned(lent.data, item, a, ctx));
    expect(deriveItemStatus(item, back.data.requests, TODAY)).toBe('available');
    expect(getActiveLoan(back.data.requests, item)).toBeUndefined();
    const hist = back.data.requests.find((r) => r.id === lent.id);
    expect(hist?.status).toBe('returned');
    expect(hist?.returnedAt).toBe(ctx.now);
  });
});

describe('lendDirectly (judge step 7)', () => {
  it('lends with a past date and is overdue for the loan', () => {
    const { data, ctx, a, b, item } = board();
    const lent = unwrap(lendDirectly(data, { itemId: item, borrowerId: b, dueDate: '2026-12-15' }, a, ctx));
    const l = getActiveLoan(lent.data.requests, item);
    expect(l?.borrowerId).toBe(b);
    expect(l && isOverdue(l, TODAY)).toBe(true);
  });

  it("reuses the borrower's pending request and declines the others", () => {
    const { data, ctx, a, b, c, item } = board();
    const rb = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    const rc = unwrap(requestItem(rb.data, { itemId: item, borrowerId: c, dueDate: '2026-12-26' }, ctx));
    const lent = unwrap(lendDirectly(rc.data, { itemId: item, borrowerId: b, dueDate: '2026-12-28' }, a, ctx));
    expect(lent.id).toBe(rb.id);
    expect(lent.data.requests.filter((r) => r.itemId === item)).toHaveLength(2);
    expect(lent.data.requests.find((r) => r.id === rc.id)?.status).toBe('declined');
  });

  it('blocks lending to yourself, by a non-owner, or when already lent', () => {
    const { data, ctx, a, b, c, item } = board();
    expect(lendDirectly(data, { itemId: item, borrowerId: a, dueDate: TODAY }, a, ctx).ok).toBe(false);
    expect(lendDirectly(data, { itemId: item, borrowerId: c, dueDate: TODAY }, b, ctx).ok).toBe(false);
    const lent = unwrap(lendDirectly(data, { itemId: item, borrowerId: b, dueDate: TODAY }, a, ctx));
    expect(lendDirectly(lent.data, { itemId: item, borrowerId: c, dueDate: TODAY }, a, ctx).ok).toBe(false);
  });
});

describe('edit & delete (judge step 9)', () => {
  it('owner edits; non-owner cannot', () => {
    const { data, ctx, a, b, item } = board();
    const input = { name: 'Test Calculator v2', category: 'Stationery' as const, ownerId: a };
    expect(editItem(data, item, b, input, ctx).ok).toBe(false);
    const edited = unwrap(editItem(data, item, a, input, ctx));
    expect(edited.data.items.find((i) => i.id === item)?.name).toBe('Test Calculator v2');
  });

  it('deleting a lent item cascades its requests and timeline', () => {
    const { data, ctx, a, b, item } = board();
    const second = unwrap(addItem(data, { name: 'Umbrella', category: 'Everyday', ownerId: a }, ctx));
    const lent = unwrap(lendDirectly(second.data, { itemId: item, borrowerId: b, dueDate: '2026-12-10' }, a, ctx));
    expect(deleteItem(lent.data, item, b).ok).toBe(false);
    const gone = unwrap(deleteItem(lent.data, item, a));
    expect(gone.data.items.map((i) => i.id)).toEqual([second.id]);
    expect(gone.data.requests.some((r) => r.itemId === item)).toBe(false);
    expect(gone.data.activity.some((e) => e.itemId === item)).toBe(false);
  });

  it('rejects blank names', () => {
    const { data, ctx, a } = board();
    expect(addItem(data, { name: '   ', category: 'Books', ownerId: a }, ctx).ok).toBe(false);
  });
});

describe('seed', () => {
  it('builds relative to today with 1 overdue, 2 lent, 2 pending and returned history', () => {
    const seed = createSeed(fixedCtx());
    const statuses = seed.items.map((i) => deriveItemStatus(i.id, seed.requests, TODAY));
    expect(seed.users).toHaveLength(5);
    expect(seed.items).toHaveLength(12);
    expect(statuses.filter((s) => s === 'overdue')).toHaveLength(1);
    expect(statuses.filter((s) => s === 'lent')).toHaveLength(2);
    expect(seed.requests.filter((r) => r.status === 'pending')).toHaveLength(2);
    expect(seed.requests.filter((r) => r.status === 'returned').length).toBeGreaterThanOrEqual(3);
    expect(seed.items.some((i) => /test calculator/i.test(i.name))).toBe(false);
    expect(seed.users.some((u) => u.id === seed.currentUserId)).toBe(true);
  });
});
