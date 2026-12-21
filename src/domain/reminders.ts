import { daysBetween, formatShortDate } from '../lib/dates';
import type { BorrowRequest, ID, ISODate } from './types';

/** Active loans involving `meId` that are due within `withinDays` days, or already overdue. Soonest first. */
export function dueSoonLoans(requests: BorrowRequest[], meId: ID, today: ISODate, withinDays = 2): BorrowRequest[] {
  return requests
    .filter(
      (r) =>
        r.status === 'approved' &&
        (r.ownerId === meId || r.borrowerId === meId) &&
        daysBetween(today, r.dueDate) <= withinDays,
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** "is due today" · "is due tomorrow" · "is due in 2 days" · "is 3 days late" */
export function dueSoonPhrase(dueDate: ISODate, today: ISODate): string {
  const d = daysBetween(today, dueDate);
  if (d === 0) return 'is due today';
  if (d === 1) return 'is due tomorrow';
  if (d > 1) return `is due in ${d} days`;
  return `is ${-d} day${d === -1 ? '' : 's'} late`;
}

/** A friendly, never-shaming reminder from owner to borrower. */
export function nudgeMessage(borrowerFirst: string, itemName: string, dueDate: ISODate, today: ISODate, ownerFirst: string): string {
  const d = daysBetween(today, dueDate);
  const when =
    d < 0
      ? `was due back on ${formatShortDate(dueDate)}`
      : d === 0
        ? 'is due back today'
        : d === 1
          ? `is due back tomorrow (${formatShortDate(dueDate)})`
          : `is due back on ${formatShortDate(dueDate)}`;
  return `Hi ${borrowerFirst}! Hope your week is going well. Just a gentle reminder that the ${itemName} you borrowed from me ${when}. Whenever it's easy for you to drop it off would be great — no stress, and thanks! — ${ownerFirst} (via BorrowBoard)`;
}
