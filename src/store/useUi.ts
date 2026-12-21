import { create } from 'zustand';
import type { ID } from '../domain/types';

/** Ephemeral UI state (never persisted): which sheet is open, and toasts. */

export type SheetState =
  | { kind: 'item-form'; itemId?: ID }
  | { kind: 'request'; itemId: ID }
  | { kind: 'lend'; itemId: ID }
  | null;

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  tone: 'success' | 'error' | 'info';
  title: string;
  body?: string;
  action?: ToastAction;
}

interface UiState {
  sheet: SheetState;
  openSheet: (sheet: NonNullable<SheetState>) => void;
  closeSheet: () => void;
  toasts: Toast[];
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
}

let nextToastId = 1;

export const useUi = create<UiState>()((set) => ({
  sheet: null,
  openSheet: (sheet) => set({ sheet }),
  closeSheet: () => set({ sheet: null }),
  toasts: [],
  pushToast: (toast) =>
    // Keep the 3 most recent so the stack never covers the screen.
    set((s) => ({ toasts: [...s.toasts, { ...toast, id: nextToastId++ }].slice(-3) })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Imperative helpers so any handler can toast without wiring props. */
export const toast = {
  success: (title: string, extra?: Pick<Toast, 'body' | 'action'>) =>
    useUi.getState().pushToast({ tone: 'success', title, ...extra }),
  info: (title: string, extra?: Pick<Toast, 'body' | 'action'>) =>
    useUi.getState().pushToast({ tone: 'info', title, ...extra }),
  error: (title: string, extra?: Pick<Toast, 'body' | 'action'>) =>
    useUi.getState().pushToast({ tone: 'error', title, ...extra }),
};
