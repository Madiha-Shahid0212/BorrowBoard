import { describe, expect, it } from 'vitest';
import { addDaysISO, daysBetween, formatShortDate, isISODate, todayLocalISO } from '../lib/dates';
import {
  canEditItem,
  canRequest,
  daysLate,
  deriveItemStatus,
  filterItems,
  isOverdue,
  validateDueDate,
  validateUserName,
} from './rules';
import { approveRequest, lendDirectly, requestItem } from './transitions';
import { board, TODAY, unwrap } from './testkit';
import type { BorrowRequest } from './types';

const loan = (dueDate: string, status: BorrowRequest['status'] = 'approved'): BorrowRequest => ({
  id: 'r',
  itemId: 'i',
  borrowerId: 'b',
  ownerId: 'a',
  dueDate,
  status,
  createdAt: '',
});

describe('local dates (UTC bug guard)', () => {
  it('tests really run in UTC+5', () => {
    expect(new Date(2026, 11, 21, 2, 30).getTimezoneOffset()).toBe(-300);
  });

  it('todayLocalISO uses the local calendar date, not UTC', () => {
    const earlyMorning = new Date(2026, 11, 21, 2, 30); // 02:30 in Karachi = 21:30 UTC the day before
    expect(earlyMorning.toISOString().slice(0, 10)).toBe('2026-12-20'); // the bug we avoid
    expect(todayLocalISO(earlyMorning)).toBe('2026-12-21');
  });

  it('date maths stays on local calendar days', () => {
    expect(addDaysISO('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDaysISO('2026-12-21', -3)).toBe('2026-12-18');
    expect(daysBetween('2026-12-18', '2026-12-21')).toBe(3);
    expect(formatShortDate('2026-12-24')).toBe('24 Dec');
  });

  it('validates ISO dates and allows past dates', () => {
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('21/12/2026')).toBe(false);
    expect(validateDueDate('')).toEqual({ ok: false, reason: 'Pick a return date.' });
    expect(validateDueDate('2020-01-01').ok).toBe(true);
  });
});

describe('isOverdue — the official rule', () => {
  it('past due date and not returned → overdue', () => {
    expect(isOverdue(loan('2026-12-20'), TODAY)).toBe(true);
    expect(daysLate(loan('2026-12-18'), TODAY)).toBe(3);
  });
  it('due today → NOT overdue', () => {
    expect(isOverdue(loan(TODAY), TODAY)).toBe(false);
    expect(daysLate(loan(TODAY), TODAY)).toBe(0);
  });
  it('future due date → not overdue', () => {
    expect(isOverdue(loan('2026-12-22'), TODAY)).toBe(false);
  });
  it('returned (or never approved) → not overdue, even with a past date', () => {
    expect(isOverdue(loan('2026-12-01', 'returned'), TODAY)).toBe(false);
    expect(isOverdue(loan('2026-12-01', 'pending'), TODAY)).toBe(false);
    expect(isOverdue(loan('2026-12-01', 'declined'), TODAY)).toBe(false);
  });
});

describe('deriveItemStatus', () => {
  it('available → requested → lent', () => {
    const { data, ctx, a, b, item } = board();
    expect(deriveItemStatus(item, data.requests, TODAY)).toBe('available');

    const req = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    expect(deriveItemStatus(item, req.data.requests, TODAY)).toBe('requested');

    const lent = unwrap(approveRequest(req.data, req.id, a, ctx));
    expect(deriveItemStatus(item, lent.data.requests, TODAY)).toBe('lent');
  });

  it('a loan created with a past date is overdue immediately', () => {
    const { data, ctx, a, b, item } = board();
    const lent = unwrap(lendDirectly(data, { itemId: item, borrowerId: b, dueDate: '2026-12-10' }, a, ctx));
    expect(deriveItemStatus(item, lent.data.requests, TODAY)).toBe('overdue');
  });
});

describe('guards', () => {
  it('owner cannot request their own item', () => {
    const { data, a, item } = board();
    expect(canRequest(data, item, a).ok).toBe(false);
  });

  it('no double-booking: a lent item cannot be requested (judge step 5)', () => {
    const { data, ctx, a, b, c, item } = board();
    const req = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    const lent = unwrap(approveRequest(req.data, req.id, a, ctx));
    const guard = canRequest(lent.data, item, c);
    expect(guard.ok).toBe(false);
    const attempt = requestItem(lent.data, { itemId: item, borrowerId: c, dueDate: '2026-12-26' }, ctx);
    expect(attempt.ok).toBe(false);
  });

  it('one pending request per user per item; others can still request', () => {
    const { data, ctx, b, c, item } = board();
    const first = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    expect(canRequest(first.data, item, b).ok).toBe(false);
    expect(canRequest(first.data, item, c).ok).toBe(true);
  });

  it('owner cannot change while a request is open', () => {
    const { data, ctx, a, b, c, item } = board();
    expect(canEditItem(data, item, a, c).ok).toBe(true);
    expect(canEditItem(data, item, b).ok).toBe(false);
    const req = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    expect(canEditItem(req.data, item, a, c).ok).toBe(false);
    expect(canEditItem(req.data, item, a, a).ok).toBe(true);
  });

  it('rejects duplicate person names, case-insensitively', () => {
    const { data } = board();
    expect(validateUserName(data.users, '  judge a ').ok).toBe(false);
    expect(validateUserName(data.users, 'Judge D').ok).toBe(true);
    expect(validateUserName(data.users, '   ').ok).toBe(false);
  });
});

describe('filterItems (judge step 2)', () => {
  it('search is case-insensitive substring and combines with category and availability', () => {
    const { data, ctx, a, b, item } = board();
    const f = (q: string, category: 'Electronics' | 'Books' | null, availableOnly = false, d = data) =>
      filterItems(d.items, { q, category, availableOnly }, d.requests, TODAY).map((i) => i.id);

    expect(f('calc', null)).toEqual([item]);
    expect(f('CALC', 'Electronics')).toEqual([item]);
    expect(f('calc', 'Books')).toEqual([]);
    expect(f('zzz', null)).toEqual([]);

    const req = unwrap(requestItem(data, { itemId: item, borrowerId: b, dueDate: '2026-12-25' }, ctx));
    expect(f('', null, true, req.data)).toEqual([item]); // requested still counts as available now
    const lent = unwrap(approveRequest(req.data, req.id, a, ctx));
    expect(f('', null, true, lent.data)).toEqual([]);
  });
});
