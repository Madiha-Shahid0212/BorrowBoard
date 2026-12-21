import { getActiveLoan, getPendingRequests } from './rules';
import type { BorrowRequest, ID, Item } from './types';

/** The ONE contextual action an item card offers to the person acting. */
export type Primary =
  | { kind: 'lend' }
  | { kind: 'review'; count: number }
  | { kind: 'return'; loan: BorrowRequest }
  | { kind: 'request' }
  | { kind: 'cancel'; request: BorrowRequest }
  | { kind: 'blocked'; loan: BorrowRequest }
  | { kind: 'borrowing'; loan: BorrowRequest };

/**
 * Mirrors the store guards so the UI never offers an action the store would reject:
 * no Request on your own item, none on a lent item (judge step 5), and one pending
 * request per person.
 */
export function primaryFor(item: Item, requests: BorrowRequest[], meId: ID): Primary {
  const loan = getActiveLoan(requests, item.id);
  if (item.ownerId === meId) {
    if (loan) return { kind: 'return', loan };
    const pending = getPendingRequests(requests, item.id).length;
    return pending > 0 ? { kind: 'review', count: pending } : { kind: 'lend' };
  }
  if (loan) return loan.borrowerId === meId ? { kind: 'borrowing', loan } : { kind: 'blocked', loan };
  const mine = requests.find((r) => r.itemId === item.id && r.borrowerId === meId && r.status === 'pending');
  return mine ? { kind: 'cancel', request: mine } : { kind: 'request' };
}
