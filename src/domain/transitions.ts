/**
 * Pure state transitions: (data, input, actor, ctx) → new data or a reason.
 * Every transition runs its guard from rules.ts first, so the store can never
 * be put into an invalid state, whatever the UI shows.
 */
import { daysBetween, formatShortDate, localDateOf } from '../lib/dates';
import {
  canApprove,
  canCancel,
  canDecline,
  canDeleteItem,
  canEditItem,
  canLendDirectly,
  canMarkReturned,
  canRequest,
  firstName,
  getActiveLoan,
  hueFor,
  isCategory,
  nameOf,
  validateDueDate,
  validateItemName,
  validateUserName,
} from './rules';
import type {
  ActivityEvent,
  ActivityType,
  BoardData,
  BorrowRequest,
  Category,
  Condition,
  Ctx,
  ID,
  ISODate,
  Item,
  User,
} from './types';

export type Outcome = { ok: true; data: BoardData; id: ID } | { ok: false; reason: string };

const fail = (reason: string): Outcome => ({ ok: false, reason });

function event(ctx: Ctx, itemId: ID, actorId: ID, type: ActivityType, text: string): ActivityEvent {
  return { id: ctx.newId(), itemId, actorId, type, text, at: ctx.now };
}

const clean = (s: string | undefined): string | undefined => {
  const t = s?.trim();
  return t ? t : undefined;
};

/* ────────────────────────────────── Users ───────────────────────────────── */

export interface UserInput {
  name: string;
  dept?: string;
}

export function addUser(data: BoardData, input: UserInput, ctx: Ctx): Outcome {
  const check = validateUserName(data.users, input.name);
  if (!check.ok) return check;
  const name = input.name.trim().replace(/\s+/g, ' ');
  const user: User = {
    id: ctx.newId(),
    name,
    dept: clean(input.dept),
    hue: hueFor(name),
    createdAt: ctx.now,
  };
  return { ok: true, id: user.id, data: { ...data, users: [...data.users, user] } };
}

/* ────────────────────────────────── Items ───────────────────────────────── */

export interface ItemInput {
  name: string;
  category: Category;
  ownerId: ID;
  description?: string;
  condition?: Condition;
}

function validateItemInput(data: BoardData, input: ItemInput): Outcome | null {
  const name = validateItemName(input.name);
  if (!name.ok) return name;
  if (!isCategory(input.category)) return fail('Pick a category.');
  if (!data.users.some((u) => u.id === input.ownerId)) return fail('Choose who owns this item.');
  return null;
}

export function addItem(data: BoardData, input: ItemInput, ctx: Ctx): Outcome {
  const invalid = validateItemInput(data, input);
  if (invalid) return invalid;
  const item: Item = {
    id: ctx.newId(),
    name: input.name.trim(),
    category: input.category,
    ownerId: input.ownerId,
    description: clean(input.description),
    condition: input.condition,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };
  return {
    ok: true,
    id: item.id,
    data: {
      ...data,
      items: [item, ...data.items],
      activity: [
        ...data.activity,
        event(ctx, item.id, input.ownerId, 'listed', `${nameOf(data, input.ownerId)} listed it`),
      ],
    },
  };
}

export function editItem(
  data: BoardData,
  itemId: ID,
  actorId: ID,
  input: ItemInput,
  ctx: Ctx,
): Outcome {
  const guard = canEditItem(data, itemId, actorId, input.ownerId);
  if (!guard.ok) return guard;
  const invalid = validateItemInput(data, input);
  if (invalid) return invalid;
  const items = data.items.map((i) =>
    i.id === itemId
      ? {
          ...i,
          name: input.name.trim(),
          category: input.category,
          ownerId: input.ownerId,
          description: clean(input.description),
          condition: input.condition,
          updatedAt: ctx.now,
        }
      : i,
  );
  return {
    ok: true,
    id: itemId,
    data: {
      ...data,
      items,
      activity: [...data.activity, event(ctx, itemId, actorId, 'edited', `${nameOf(data, actorId)} edited the details`)],
    },
  };
}

/** Deletes the item and cascades: its requests (incl. an active loan), waitlist and timeline. */
export function deleteItem(data: BoardData, itemId: ID, actorId: ID): Outcome {
  const guard = canDeleteItem(data, itemId, actorId);
  if (!guard.ok) return guard;
  return {
    ok: true,
    id: itemId,
    data: {
      ...data,
      items: data.items.filter((i) => i.id !== itemId),
      requests: data.requests.filter((r) => r.itemId !== itemId),
      waitlist: data.waitlist.filter((w) => w.itemId !== itemId),
      activity: data.activity.filter((a) => a.itemId !== itemId),
    },
  };
}

/* ──────────────────────────────── Requests ──────────────────────────────── */

export interface RequestInput {
  itemId: ID;
  borrowerId: ID;
  dueDate: ISODate;
  note?: string;
}

export function requestItem(data: BoardData, input: RequestInput, ctx: Ctx): Outcome {
  const guard = canRequest(data, input.itemId, input.borrowerId);
  if (!guard.ok) return guard;
  const date = validateDueDate(input.dueDate);
  if (!date.ok) return date;
  const item = data.items.find((i) => i.id === input.itemId);
  if (!item) return fail('This item no longer exists.');
  const req: BorrowRequest = {
    id: ctx.newId(),
    itemId: item.id,
    borrowerId: input.borrowerId,
    ownerId: item.ownerId,
    dueDate: input.dueDate,
    note: clean(input.note),
    status: 'pending',
    createdAt: ctx.now,
  };
  return {
    ok: true,
    id: req.id,
    data: {
      ...data,
      requests: [...data.requests, req],
      activity: [
        ...data.activity,
        event(
          ctx,
          item.id,
          input.borrowerId,
          'requested',
          `${nameOf(data, input.borrowerId)} asked to borrow it until ${formatShortDate(input.dueDate)}`,
        ),
      ],
    },
  };
}

/** Declines every other pending request on the item with "Lent to {name}". */
function autoDeclineOthers(
  requests: BorrowRequest[],
  itemId: ID,
  keepId: ID,
  borrowerName: string,
  ctx: Ctx,
): BorrowRequest[] {
  return requests.map((r) =>
    r.itemId === itemId && r.status === 'pending' && r.id !== keepId
      ? { ...r, status: 'declined', decidedAt: ctx.now, declineReason: `Lent to ${borrowerName}` }
      : r,
  );
}

export function approveRequest(data: BoardData, requestId: ID, actorId: ID, ctx: Ctx): Outcome {
  const guard = canApprove(data, requestId, actorId);
  if (!guard.ok) return guard;
  const req = data.requests.find((r) => r.id === requestId);
  if (!req) return fail('This request no longer exists.');
  const approved = data.requests.map((r) =>
    r.id === requestId ? { ...r, status: 'approved' as const, decidedAt: ctx.now } : r,
  );
  return {
    ok: true,
    id: requestId,
    data: {
      ...data,
      requests: autoDeclineOthers(approved, req.itemId, requestId, firstName(data, req.borrowerId), ctx),
      activity: [
        ...data.activity,
        event(
          ctx,
          req.itemId,
          actorId,
          'approved',
          `${nameOf(data, actorId)} lent it to ${nameOf(data, req.borrowerId)}, due ${formatShortDate(req.dueDate)}`,
        ),
      ],
    },
  };
}

export function declineRequest(
  data: BoardData,
  requestId: ID,
  actorId: ID,
  reason: string | undefined,
  ctx: Ctx,
): Outcome {
  const guard = canDecline(data, requestId, actorId);
  if (!guard.ok) return guard;
  const req = data.requests.find((r) => r.id === requestId);
  if (!req) return fail('This request no longer exists.');
  return {
    ok: true,
    id: requestId,
    data: {
      ...data,
      requests: data.requests.map((r) =>
        r.id === requestId
          ? { ...r, status: 'declined', decidedAt: ctx.now, declineReason: clean(reason) }
          : r,
      ),
      activity: [
        ...data.activity,
        event(ctx, req.itemId, actorId, 'declined', `${nameOf(data, actorId)} declined ${firstName(data, req.borrowerId)}'s request`),
      ],
    },
  };
}

export function cancelRequest(data: BoardData, requestId: ID, actorId: ID, ctx: Ctx): Outcome {
  const guard = canCancel(data, requestId, actorId);
  if (!guard.ok) return guard;
  const req = data.requests.find((r) => r.id === requestId);
  if (!req) return fail('This request no longer exists.');
  return {
    ok: true,
    id: requestId,
    data: {
      ...data,
      requests: data.requests.map((r) =>
        r.id === requestId ? { ...r, status: 'cancelled', decidedAt: ctx.now } : r,
      ),
      activity: [
        ...data.activity,
        event(ctx, req.itemId, actorId, 'cancelled', `${nameOf(data, actorId)} cancelled their request`),
      ],
    },
  };
}

/* ───────────────────────────────── Loans ────────────────────────────────── */

export function markReturned(data: BoardData, itemId: ID, actorId: ID, ctx: Ctx): Outcome {
  const guard = canMarkReturned(data, itemId, actorId);
  if (!guard.ok) return guard;
  const loan = getActiveLoan(data.requests, itemId);
  if (!loan) return fail("This item isn't lent out right now.");
  const late = daysBetween(loan.dueDate, localDateOf(ctx.now));
  const when = late > 0 ? ` — ${late} day${late === 1 ? '' : 's'} late` : ' — on time';
  return {
    ok: true,
    id: loan.id,
    data: {
      ...data,
      requests: data.requests.map((r) =>
        r.id === loan.id ? { ...r, status: 'returned', returnedAt: ctx.now } : r,
      ),
      activity: [
        ...data.activity,
        event(ctx, itemId, actorId, 'returned', `Returned by ${nameOf(data, loan.borrowerId)}${when}`),
      ],
    },
  };
}

export interface LendInput {
  itemId: ID;
  borrowerId: ID;
  dueDate: ISODate;
  note?: string;
}

/**
 * Owner shortcut: lend in one step (past dates allowed). If the borrower already
 * has a pending request it is approved with the new date; others are auto-declined.
 */
export function lendDirectly(data: BoardData, input: LendInput, actorId: ID, ctx: Ctx): Outcome {
  const guard = canLendDirectly(data, input.itemId, actorId, input.borrowerId);
  if (!guard.ok) return guard;
  const date = validateDueDate(input.dueDate);
  if (!date.ok) return date;
  const existing = data.requests.find(
    (r) => r.itemId === input.itemId && r.borrowerId === input.borrowerId && r.status === 'pending',
  );
  const loan: BorrowRequest = {
    ...(existing ?? {
      id: ctx.newId(),
      itemId: input.itemId,
      borrowerId: input.borrowerId,
      ownerId: actorId,
      createdAt: ctx.now,
    }),
    dueDate: input.dueDate,
    note: clean(input.note) ?? existing?.note,
    status: 'approved',
    decidedAt: ctx.now,
  };
  const requests = existing
    ? data.requests.map((r) => (r.id === existing.id ? loan : r))
    : [...data.requests, loan];
  return {
    ok: true,
    id: loan.id,
    data: {
      ...data,
      requests: autoDeclineOthers(requests, input.itemId, loan.id, firstName(data, input.borrowerId), ctx),
      activity: [
        ...data.activity,
        event(
          ctx,
          input.itemId,
          actorId,
          'lent',
          `${nameOf(data, actorId)} lent it to ${nameOf(data, input.borrowerId)}, due ${formatShortDate(input.dueDate)}`,
        ),
      ],
    },
  };
}
