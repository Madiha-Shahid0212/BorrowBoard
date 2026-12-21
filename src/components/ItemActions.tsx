import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Hourglass, Send, X } from 'lucide-react';
import { formatShortDate } from '../lib/dates';
import { plural } from '../lib/format';
import type { ID } from '../domain/types';
import { primaryFor, type Primary } from '../domain/viewer';
import { useBoard } from '../store/useBoard';
import { toast, useUi } from '../store/useUi';
import type { ItemView } from '../store/selectors';
import { ReturnButton } from './Rows';
import { Button } from './ui/Button';

export function usePrimaryAction(view: ItemView): Primary {
  const meId = useBoard((s) => s.currentUserId);
  const requests = useBoard((s) => s.requests);
  return primaryFor(view.item, requests, meId);
}

/** Renders the primary action as a full-width-on-mobile button (or a disabled stamp-like note). */
export function PrimaryAction({ view, primary }: { view: ItemView; primary: Primary }) {
  const navigate = useNavigate();
  const openSheet = useUi((s) => s.openSheet);
  const cancelRequest = useBoard((s) => s.cancelRequest);
  const users = useBoard((s) => s.users);
  const name = (id: ID) => users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'them';
  const { item } = view;

  switch (primary.kind) {
    case 'lend':
      return (
        <Button icon={ArrowUpRight} onClick={() => openSheet({ kind: 'lend', itemId: item.id })}>
          Lend to…
        </Button>
      );
    case 'review':
      return (
        <Button icon={Hourglass} onClick={() => navigate(`/item/${item.id}#requests`)}>
          Review {plural(primary.count, 'request')}
        </Button>
      );
    case 'return':
      return <ReturnButton loan={primary.loan} />;
    case 'request':
      return (
        <Button icon={Send} onClick={() => openSheet({ kind: 'request', itemId: item.id })}>
          Request
        </Button>
      );
    case 'cancel':
      return (
        <Button
          variant="secondary"
          icon={X}
          onClick={() => {
            const result = cancelRequest(primary.request.id);
            if (!result.ok) return toast.error("Couldn't cancel", { body: result.reason });
            toast.success('Request cancelled', { body: `${name(item.ownerId)} won't see it any more. You can ask again anytime.` });
          }}
        >
          Cancel request
        </Button>
      );
    case 'blocked':
      return (
        <span
          aria-disabled="true"
          className="inline-flex min-h-11 items-center rounded border border-dashed border-st-lent px-3 font-mono text-xs font-medium uppercase tracking-wide text-st-lent"
        >
          Lent out · due {formatShortDate(primary.loan.dueDate)}
        </span>
      );
    case 'borrowing':
      return (
        <span className="inline-flex min-h-11 items-center rounded border border-dashed border-line px-3 text-sm text-ink-soft">
          You have this · return to {name(item.ownerId)}
        </span>
      );
  }
}
