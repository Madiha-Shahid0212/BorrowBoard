import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { localDateOf } from '../lib/dates';
import { CATEGORY_ICONS, dueText, plural, stampText } from '../lib/format';
import { useToday } from '../lib/useToday';
import { useBoard } from '../store/useBoard';
import { useUi } from '../store/useUi';
import type { ItemView } from '../store/selectors';
import { PrimaryAction, usePrimaryAction } from './ItemActions';
import { StatusStamp } from './StatusStamp';
import { Avatar } from './ui/Avatar';
import { IconButton } from './ui/Button';
import { Card, Perforation } from './ui/Card';

/** One line under the owner that says where the item is right now. */
function WhereaboutsLine({ view }: { view: ItemView }) {
  const today = useToday();
  const meId = useBoard((s) => s.currentUserId);
  const users = useBoard((s) => s.users);
  const first = (id: string) => (id === meId ? 'you' : (users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'someone'));
  const { status, loan, pending, lastReturn } = view;

  if (loan) {
    return (
      <p className="text-sm text-ink-soft">
        With {first(loan.borrowerId)} ·{' '}
        <span className={`font-mono text-xs font-medium ${status === 'overdue' ? 'text-st-overdue' : 'text-ink'}`}>
          {dueText(loan.dueDate, today)}
        </span>
      </p>
    );
  }
  if (pending.length > 0) {
    return <p className="text-sm text-ink-soft">{plural(pending.length, 'pending request')} · still open to others</p>;
  }
  if (lastReturn?.returnedAt && localDateOf(lastReturn.returnedAt) === today) {
    return <p className="text-sm text-st-returned">Available · returned today</p>;
  }
  return <p className="text-sm text-ink-soft">Ready to borrow</p>;
}

/** The "borrow card": body, perforation, and one contextual action like a ticket stub. */
export function ItemCard({ view }: { view: ItemView }) {
  const today = useToday();
  const owner = useBoard((s) => s.users.find((u) => u.id === view.item.ownerId));
  const meId = useBoard((s) => s.currentUserId);
  const openSheet = useUi((s) => s.openSheet);
  const primary = usePrimaryAction(view);
  const { item, status, loan, pending } = view;
  const Icon = CATEGORY_ICONS[item.category];
  const isOwner = item.ownerId === meId;

  return (
    <Card className="flex flex-col transition-colors duration-150 hover:border-ink-faint">
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded bg-sand text-ink-soft">
            <Icon size={18} strokeWidth={1.5} />
          </span>
          <StatusStamp tone={status} text={stampText(status, loan, pending.length, today)} />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-ink-faint">{item.category}</p>
          <h3 className="font-serif text-lg leading-snug text-ink">
            <Link to={`/item/${item.id}`} className="underline-offset-4 hover:text-clay-deep hover:underline">
              {item.name}
            </Link>
          </h3>
        </div>
        <div className="mt-auto flex flex-col gap-1.5">
          <p className="flex items-center gap-2 text-sm text-ink">
            <Avatar user={owner} size="sm" />
            <span className="truncate">{isOwner ? 'Yours' : (owner?.name ?? 'Unknown owner')}</span>
          </p>
          <WhereaboutsLine view={view} />
        </div>
      </div>
      <Perforation />
      <div className="flex items-center justify-between gap-2 p-3 pl-4">
        <PrimaryAction view={view} primary={primary} />
        {isOwner && <IconButton icon={Pencil} label={`Edit ${item.name}`} onClick={() => openSheet({ kind: 'item-form', itemId: item.id })} />}
      </div>
    </Card>
  );
}
