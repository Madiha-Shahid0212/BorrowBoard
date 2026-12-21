import { useMemo } from 'react';
import { deriveItemStatus, getActiveLoan, getPendingRequests } from '../domain/rules';
import type { BorrowRequest, ID, Item, ItemStatus, User } from '../domain/types';
import { useToday } from '../lib/useToday';
import { useBoard } from './useBoard';

/*
 * Zustand v5 re-renders forever if a selector returns a new array/object each call,
 * so selectors only return stored references or primitives; derivations use useMemo.
 */

export const useMe = (): User | undefined =>
  useBoard((s) => s.users.find((u) => u.id === s.currentUserId));

export const useUser = (id: ID | undefined): User | undefined =>
  useBoard((s) => s.users.find((u) => u.id === id));

/** Pending requests waiting for the current user's decision. */
export const useInboxCount = (): number =>
  useBoard((s) => s.requests.filter((r) => r.status === 'pending' && r.ownerId === s.currentUserId).length);

export interface ItemView {
  item: Item;
  status: ItemStatus;
  loan?: BorrowRequest;
  pending: BorrowRequest[];
  /** Most recent returned loan, for "returned today" recency labels. */
  lastReturn?: BorrowRequest;
}

export function buildItemView(item: Item, requests: BorrowRequest[], today: string): ItemView {
  const returned = requests
    .filter((r) => r.itemId === item.id && r.status === 'returned' && r.returnedAt)
    .sort((a, b) => (b.returnedAt ?? '').localeCompare(a.returnedAt ?? ''));
  return {
    item,
    status: deriveItemStatus(item.id, requests, today),
    loan: getActiveLoan(requests, item.id),
    pending: getPendingRequests(requests, item.id),
    lastReturn: returned[0],
  };
}

export function useItemView(itemId: ID | undefined): ItemView | undefined {
  const item = useBoard((s) => s.items.find((i) => i.id === itemId));
  const requests = useBoard((s) => s.requests);
  const today = useToday();
  return useMemo(() => (item ? buildItemView(item, requests, today) : undefined), [item, requests, today]);
}
