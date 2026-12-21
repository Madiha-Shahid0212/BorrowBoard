export type ID = string;
/** 'YYYY-MM-DD' — a LOCAL calendar date, never a UTC timestamp. */
export type ISODate = string;

export interface User {
  id: ID;
  name: string;
  dept?: string;
  hue: number;
  createdAt: string;
}

export const CATEGORIES = [
  'Books',
  'Electronics',
  'Lab Gear',
  'Stationery',
  'Sports',
  'Everyday',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CONDITIONS = ['New', 'Good', 'Used'] as const;
export type Condition = (typeof CONDITIONS)[number];

export interface Item {
  id: ID;
  name: string;
  category: Category;
  ownerId: ID;
  description?: string;
  condition?: Condition;
  createdAt: string;
  updatedAt: string;
}

export type RequestStatus = 'pending' | 'approved' | 'declined' | 'cancelled' | 'returned';

export interface BorrowRequest {
  id: ID;
  itemId: ID;
  borrowerId: ID;
  ownerId: ID;
  dueDate: ISODate;
  note?: string;
  status: RequestStatus;
  createdAt: string;
  decidedAt?: string;
  returnedAt?: string;
  declineReason?: string;
}

export interface WaitlistEntry {
  id: ID;
  itemId: ID;
  userId: ID;
  createdAt: string;
}

export type ActivityType =
  | 'listed'
  | 'edited'
  | 'requested'
  | 'approved'
  | 'declined'
  | 'cancelled'
  | 'lent'
  | 'returned';

export interface ActivityEvent {
  id: ID;
  itemId: ID;
  actorId: ID;
  type: ActivityType;
  text: string;
  at: string;
}

/** Derived, never stored. 'returned' is a history label, not a live status. */
export type ItemStatus = 'available' | 'requested' | 'lent' | 'overdue';

/** Everything that is persisted, apart from who is acting. */
export interface BoardData {
  users: User[];
  items: Item[];
  requests: BorrowRequest[];
  waitlist: WaitlistEntry[];
  activity: ActivityEvent[];
}

export type GuardResult = { ok: true } | { ok: false; reason: string };

/** Injected so transitions stay pure and tests stay deterministic. */
export interface Ctx {
  /** Full ISO timestamp for createdAt / decidedAt / returnedAt. */
  now: string;
  /** Local calendar date, from todayLocalISO(). */
  today: ISODate;
  newId: () => ID;
}
