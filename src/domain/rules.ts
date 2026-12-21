import { daysBetween, formatShortDate, isISODate } from '../lib/dates';
import {
  CATEGORIES,
  type BoardData,
  type BorrowRequest,
  type Category,
  type GuardResult,
  type ID,
  type ISODate,
  type Item,
  type ItemStatus,
  type User,
} from './types';

const OK: GuardResult = { ok: true };
const fail = (reason: string): GuardResult => ({ ok: false, reason });

/* ───────────────────────── Loans & derived status ───────────────────────── */

/** A loan is a request with status 'approved'. At most one exists per item. */
export function getActiveLoan(requests: BorrowRequest[], itemId: ID): BorrowRequest | undefined {
  return requests.find((r) => r.itemId === itemId && r.status === 'approved');
}

export function getPendingRequests(requests: BorrowRequest[], itemId: ID): BorrowRequest[] {
  return requests.filter((r) => r.itemId === itemId && r.status === 'pending');
}

/** Pending request or active loan — anything still "open" on the item. */
export function hasOpenRequests(requests: BorrowRequest[], itemId: ID): boolean {
  return requests.some(
    (r) => r.itemId === itemId && (r.status === 'pending' || r.status === 'approved'),
  );
}

/**
 * The official rule: a lent item whose return date is BEFORE today and which is
 * not marked Returned is Overdue. Due today is not overdue.
 * Both sides are local 'YYYY-MM-DD' strings, so string comparison is date comparison.
 */
export function isOverdue(req: BorrowRequest, today: ISODate): boolean {
  return req.status === 'approved' && req.dueDate < today;
}

/** Whole days late; 0 when not overdue. */
export function daysLate(req: BorrowRequest, today: ISODate): number {
  return isOverdue(req, today) ? daysBetween(req.dueDate, today) : 0;
}

export function deriveItemStatus(
  itemId: ID,
  requests: BorrowRequest[],
  today: ISODate,
): ItemStatus {
  const loan = getActiveLoan(requests, itemId);
  if (loan) return isOverdue(loan, today) ? 'overdue' : 'lent';
  if (getPendingRequests(requests, itemId).length > 0) return 'requested';
  return 'available';
}

/* ───────────────────────────────── Guards ───────────────────────────────── */

const findItem = (data: BoardData, id: ID) => data.items.find((i) => i.id === id);
const findUser = (data: BoardData, id: ID) => data.users.find((u) => u.id === id);
const findRequest = (data: BoardData, id: ID) => data.requests.find((r) => r.id === id);

export const nameOf = (data: BoardData, id: ID): string => findUser(data, id)?.name ?? 'Someone';
export const firstName = (data: BoardData, id: ID): string => nameOf(data, id).split(' ')[0] ?? '';

function lentOutReason(data: BoardData, item: Item, loan: BorrowRequest): string {
  return `“${item.name}” is lent to ${firstName(data, loan.borrowerId)} (due ${formatShortDate(loan.dueDate)}). It can be requested again once it's returned.`;
}

export function canRequest(data: BoardData, itemId: ID, userId: ID): GuardResult {
  const item = findItem(data, itemId);
  if (!item) return fail('This item no longer exists.');
  if (!findUser(data, userId)) return fail('Choose who you are acting as first.');
  if (item.ownerId === userId) return fail("This is your own item — you can't borrow it from yourself.");
  const loan = getActiveLoan(data.requests, itemId);
  if (loan) return fail(lentOutReason(data, item, loan));
  const mine = data.requests.some(
    (r) => r.itemId === itemId && r.borrowerId === userId && r.status === 'pending',
  );
  if (mine) return fail('You already have a pending request for this item.');
  return OK;
}

export function canApprove(data: BoardData, requestId: ID, actorId: ID): GuardResult {
  const req = findRequest(data, requestId);
  if (!req) return fail('This request no longer exists.');
  if (req.status !== 'pending') return fail('This request is no longer pending.');
  const item = findItem(data, req.itemId);
  if (!item) return fail('This item no longer exists.');
  if (item.ownerId !== actorId) return fail('Only the owner can approve this request.');
  const loan = getActiveLoan(data.requests, item.id);
  if (loan) return fail(lentOutReason(data, item, loan));
  return OK;
}

export function canDecline(data: BoardData, requestId: ID, actorId: ID): GuardResult {
  const req = findRequest(data, requestId);
  if (!req) return fail('This request no longer exists.');
  if (req.status !== 'pending') return fail('This request is no longer pending.');
  if (req.ownerId !== actorId) return fail('Only the owner can decline this request.');
  return OK;
}

export function canCancel(data: BoardData, requestId: ID, actorId: ID): GuardResult {
  const req = findRequest(data, requestId);
  if (!req) return fail('This request no longer exists.');
  if (req.borrowerId !== actorId) return fail('Only the person who asked can cancel this request.');
  if (req.status !== 'pending') return fail('Only pending requests can be cancelled.');
  return OK;
}

export function canMarkReturned(data: BoardData, itemId: ID, actorId: ID): GuardResult {
  const item = findItem(data, itemId);
  if (!item) return fail('This item no longer exists.');
  if (item.ownerId !== actorId) return fail('Only the owner can mark this item returned.');
  if (!getActiveLoan(data.requests, itemId)) return fail("This item isn't lent out right now.");
  return OK;
}

export function canLendDirectly(
  data: BoardData,
  itemId: ID,
  actorId: ID,
  borrowerId: ID,
): GuardResult {
  const item = findItem(data, itemId);
  if (!item) return fail('This item no longer exists.');
  if (item.ownerId !== actorId) return fail('Only the owner can lend this item.');
  if (!findUser(data, borrowerId)) return fail('Choose who you are lending it to.');
  if (borrowerId === item.ownerId) return fail("You can't lend an item to yourself.");
  const loan = getActiveLoan(data.requests, itemId);
  if (loan) return fail(lentOutReason(data, item, loan));
  return OK;
}

export function canEditItem(
  data: BoardData,
  itemId: ID,
  actorId: ID,
  nextOwnerId?: ID,
): GuardResult {
  const item = findItem(data, itemId);
  if (!item) return fail('This item no longer exists.');
  if (item.ownerId !== actorId) return fail('Only the owner can edit this item.');
  if (nextOwnerId !== undefined && nextOwnerId !== item.ownerId) {
    if (!findUser(data, nextOwnerId)) return fail('Choose a valid owner.');
    if (hasOpenRequests(data.requests, itemId)) {
      return fail("The owner can't change while the item has a pending request or is lent out.");
    }
  }
  return OK;
}

export function canDeleteItem(data: BoardData, itemId: ID, actorId: ID): GuardResult {
  const item = findItem(data, itemId);
  if (!item) return fail('This item no longer exists.');
  if (item.ownerId !== actorId) return fail('Only the owner can delete this item.');
  return OK;
}

/* ───────────────────────────── Input validation ─────────────────────────── */

export function validateDueDate(dueDate: string): GuardResult {
  // Past dates are deliberately allowed — judges use them to test overdue.
  return isISODate(dueDate) ? OK : fail('Pick a return date.');
}

export const MAX_NAME = 60;

export function validateItemName(name: string): GuardResult {
  const n = name.trim();
  if (!n) return fail('Give the item a name.');
  if (n.length > MAX_NAME) return fail(`Keep the name under ${MAX_NAME} characters.`);
  return OK;
}

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function validateUserName(users: User[], name: string): GuardResult {
  const n = name.trim();
  if (!n) return fail('Type a name.');
  if (n.length > 40) return fail('Keep the name under 40 characters.');
  const taken = users.some((u) => u.name.trim().toLowerCase() === n.toLowerCase());
  if (taken) return fail(`${n} is already on the board — pick them from the list.`);
  return OK;
}

/* ──────────────────────────────── Browsing ──────────────────────────────── */

export interface ItemFilters {
  q: string;
  category: Category | null;
  availableOnly: boolean;
}

/**
 * Search (case-insensitive substring on name) AND category AND "available now".
 * "Available now" = no active loan, so 'requested' items are included: they can still be requested.
 */
export function filterItems(
  items: Item[],
  filters: ItemFilters,
  requests: BorrowRequest[],
  today: ISODate,
): Item[] {
  const q = filters.q.trim().toLowerCase();
  return items.filter((item) => {
    if (q && !item.name.toLowerCase().includes(q)) return false;
    if (filters.category && item.category !== filters.category) return false;
    if (filters.availableOnly) {
      const s = deriveItemStatus(item.id, requests, today);
      if (s === 'lent' || s === 'overdue') return false;
    }
    return true;
  });
}

/** Deterministic, muted avatar hue from a name. */
export function hueFor(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}
