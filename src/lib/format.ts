import { formatDistanceToNowStrict } from 'date-fns';
import {
  ArrowUpRight,
  Backpack,
  BookOpen,
  CircleCheck,
  CircleExclamationPoint,
  CornerDownLeft,
  Cpu,
  Dumbbell,
  FlaskConical,
  Hourglass,
  PencilRuler,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { BorrowRequest, Category, ISODate, ItemStatus, RequestStatus } from '../domain/types';
import { daysBetween, formatShortDate } from './dates';

/** Every visual tone a stamp can take: item statuses plus request outcomes. */
export type Tone = ItemStatus | 'returned' | 'declined';

interface ToneMeta {
  label: string;
  icon: LucideIcon;
  /** text + border colour */
  ink: string;
  /** tint background */
  tint: string;
}

export const TONES: Record<Tone, ToneMeta> = {
  available: { label: 'Available', icon: CircleCheck, ink: 'text-st-available border-st-available', tint: 'bg-st-available-bg' },
  requested: { label: 'Requested', icon: Hourglass, ink: 'text-st-requested border-st-requested', tint: 'bg-st-requested-bg' },
  lent: { label: 'Lent out', icon: ArrowUpRight, ink: 'text-st-lent border-st-lent', tint: 'bg-st-lent-bg' },
  overdue: { label: 'Overdue', icon: CircleExclamationPoint, ink: 'text-st-overdue border-st-overdue', tint: 'bg-st-overdue-bg' },
  returned: { label: 'Returned', icon: CornerDownLeft, ink: 'text-st-returned border-st-returned', tint: 'bg-st-returned-bg' },
  declined: { label: 'Declined', icon: X, ink: 'text-st-declined border-st-declined', tint: 'bg-st-declined-bg' },
};

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  Books: BookOpen,
  Electronics: Cpu,
  'Lab Gear': FlaskConical,
  Stationery: PencilRuler,
  Sports: Dumbbell,
  Everyday: Backpack,
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Due today" · "Due tomorrow" · "Due in 4 days" · "3 days late" — for an approved loan. */
export function dueText(dueDate: ISODate, today: ISODate): string {
  const d = daysBetween(today, dueDate);
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  if (d > 1) return `Due in ${d} days`;
  return `${plural(-d, 'day')} late`;
}

/** The text inside the rubber stamp. */
export function stampText(status: ItemStatus, loan: BorrowRequest | undefined, pending: number, today: ISODate): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'requested':
      return `Requested · ${pending} pending`;
    case 'lent':
      return loan && loan.dueDate === today ? 'Lent · due today' : `Lent · due ${loan ? formatShortDate(loan.dueDate) : ''}`;
    case 'overdue':
      return `Overdue · ${plural(loan ? daysBetween(loan.dueDate, today) : 0, 'day')}`;
  }
}

/** Tone + label for a request row (Inbox, My requests, history). */
export function requestTone(status: RequestStatus, overdue: boolean): { tone: Tone; label: string } {
  switch (status) {
    case 'pending':
      return { tone: 'requested', label: 'Pending' };
    case 'approved':
      return overdue ? { tone: 'overdue', label: 'Overdue' } : { tone: 'lent', label: 'Approved · lent' };
    case 'declined':
      return { tone: 'declined', label: 'Declined' };
    case 'cancelled':
      return { tone: 'declined', label: 'Cancelled' };
    case 'returned':
      return { tone: 'returned', label: 'Returned' };
  }
}

export const timeAgo = (timestamp: string) => `${formatDistanceToNowStrict(new Date(timestamp))} ago`;
