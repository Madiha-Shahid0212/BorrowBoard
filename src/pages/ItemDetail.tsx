import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, PackageX, Pencil, Trash } from 'lucide-react';
import { format } from 'date-fns';
import { formatShortDate, localDateOf } from '../lib/dates';
import { CATEGORY_ICONS, dueText, stampText } from '../lib/format';
import { useToday } from '../lib/useToday';
import { useItemView, useUser, type ItemView } from '../store/selectors';
import { useBoard } from '../store/useBoard';
import { toast, useUi } from '../store/useUi';
import { PrimaryAction, usePrimaryAction } from '../components/ItemActions';
import { DecisionButtons, RequestRow } from '../components/Rows';
import { StatusStamp } from '../components/StatusStamp';
import { Avatar } from '../components/ui/Avatar';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Section } from '../components/ui/Section';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-t border-dashed border-line pt-3">
      <dt className="text-xs uppercase tracking-wide text-ink-faint">{label}</dt>
      <dd className="text-sm text-ink">{children}</dd>
    </div>
  );
}

export default function ItemDetail() {
  const { id } = useParams();
  const view = useItemView(id);
  if (!view) {
    return (
      <EmptyState
        icon={PackageX}
        title="This item was removed"
        action={
          <Link to="/" className={buttonClass('primary')}>
            Back to the board
          </Link>
        }
      >
        Its owner may have deleted it, or the link is wrong. Everything still listed is on the board.
      </EmptyState>
    );
  }
  return <ItemDetailBody view={view} />;
}

function ItemDetailBody({ view }: { view: ItemView }) {
  const today = useToday();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const meId = useBoard((s) => s.currentUserId);
  const activity = useBoard((s) => s.activity);
  const deleteItem = useBoard((s) => s.deleteItem);
  const openSheet = useUi((s) => s.openSheet);
  const owner = useUser(view.item.ownerId);
  const borrower = useUser(view.loan?.borrowerId);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const primary = usePrimaryAction(view);
  const itemId = view.item.id;

  const timeline = useMemo(
    () => activity.filter((e) => e.itemId === itemId).sort((a, b) => b.at.localeCompare(a.at)),
    [activity, itemId],
  );

  useEffect(() => {
    if (hash === '#requests') document.getElementById('requests')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const { item, status, loan, pending } = view;
  const Icon = CATEGORY_ICONS[item.category];
  const isOwner = item.ownerId === meId;
  const first = (name?: string) => name?.split(' ')[0] ?? 'them';

  const remove = () => {
    const name = item.name;
    const result = deleteItem(item.id);
    setConfirmDelete(false);
    if (!result.ok) return toast.error("Couldn't delete", { body: result.reason });
    navigate('/', { replace: true });
    toast.success(`Deleted “${name}”`, { body: 'It’s gone from the board and everyone’s lists.' });
  };

  return (
    <div className="flex flex-col gap-8">
      <Link to="/" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium text-ink-soft hover:text-ink md:min-h-0">
        <ArrowLeft aria-hidden size={16} /> Board
      </Link>

      <Card className="flex flex-col gap-6 p-5 md:p-8">
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-sm text-ink-soft">
              <span className="inline-flex size-9 items-center justify-center rounded bg-sand">
                <Icon aria-hidden size={18} strokeWidth={1.5} />
              </span>
              {item.category}
              {item.condition && <> · {item.condition}</>}
            </p>
            <h1 className="mt-3 font-serif text-xl leading-tight text-ink md:text-2xl">{item.name}</h1>
          </div>
          <div className="self-start sm:pt-2">
            <StatusStamp tone={status} size="lg" text={stampText(status, loan, pending.length, today)} />
          </div>
        </div>

        {item.description && <p className="max-w-prose text-ink-soft">{item.description}</p>}

        {loan && status === 'overdue' && (
          <p className="rounded border border-st-overdue bg-st-overdue-bg px-4 py-3 text-sm text-st-overdue">
            {loan.borrowerId === meId
              ? `This was due ${dueText(loan.dueDate, today).replace(' late', '')} ago. A quick return keeps lending on campus friendly.`
              : `${first(borrower?.name)} was due to return this on ${formatShortDate(loan.dueDate)} — ${dueText(loan.dueDate, today)}.`}
          </p>
        )}

        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Owner">
            <span className="inline-flex items-center gap-2">
              <Avatar user={owner} size="sm" />
              {owner?.name ?? 'Unknown'}
              {isOwner && <span className="text-ink-faint">(you)</span>}
            </span>
          </Fact>
          <Fact label="With">
            {loan ? (
              <span className="inline-flex items-center gap-2">
                <Avatar user={borrower} size="sm" />
                {borrower?.name ?? 'Unknown'}
                {loan.borrowerId === meId && <span className="text-ink-faint">(you)</span>}
              </span>
            ) : (
              <span className="text-ink-soft">On the shelf — nobody has it</span>
            )}
          </Fact>
          <Fact label="Due back">
            {loan ? (
              <span className="font-mono text-sm">
                {formatShortDate(loan.dueDate)} ·{' '}
                <span className={status === 'overdue' ? 'text-st-overdue' : 'text-ink-soft'}>{dueText(loan.dueDate, today)}</span>
              </span>
            ) : (
              <span className="text-ink-soft">—</span>
            )}
          </Fact>
          <Fact label="Listed">
            <span className="font-mono text-sm">{formatShortDate(localDateOf(item.createdAt))}</span>
          </Fact>
        </dl>

        <div className="flex flex-wrap items-center gap-2 border-t-2 border-dashed border-line pt-5">
          <PrimaryAction view={view} primary={primary} />
          {isOwner && primary.kind === 'review' && (
            <Button variant="secondary" icon={ArrowUpRight} onClick={() => openSheet({ kind: 'lend', itemId: item.id })}>
              Lend to…
            </Button>
          )}
          {isOwner && (
            <>
              <Button variant="secondary" icon={Pencil} onClick={() => openSheet({ kind: 'item-form', itemId: item.id })}>
                Edit
              </Button>
              <Button variant="ghost" icon={Trash} onClick={() => setConfirmDelete(true)} className="text-st-overdue hover:text-st-overdue">
                Delete
              </Button>
            </>
          )}
        </div>
      </Card>

      {isOwner && pending.length > 0 && (
        <Section id="requests" title="Requests" count={pending.length} hint="Approving one lends it out and declines the rest automatically.">
          <ul className="flex flex-col gap-3">
            {pending.map((r) => (
              <li key={r.id}>
                <RequestRow request={r} showItem={false} actions={<DecisionButtons request={r} />} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="History">
        {timeline.length === 0 ? (
          <p className="text-sm text-ink-soft">No activity yet.</p>
        ) : (
          <ol className="relative ml-2 flex flex-col gap-4 border-l border-line pl-6">
            {timeline.map((e) => (
              <li key={e.id} className="relative">
                <span aria-hidden className="absolute -left-[29px] top-1.5 size-2.5 rounded-full border-2 border-paper bg-clay" />
                <p className="text-sm text-ink">{e.text}</p>
                <p className="font-mono text-xs text-ink-faint">{format(new Date(e.at), 'd MMM, HH:mm')}</p>
              </li>
            ))}
          </ol>
        )}
      </Section>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete “${item.name}”?`}
        confirmLabel={loan ? 'Delete and close loan' : 'Delete item'}
        cancelLabel="Keep it"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      >
        {loan ? (
          <p>
            <strong className="text-st-overdue">It's lent to {borrower?.name ?? 'someone'} right now.</strong> Deleting closes that loan and
            removes its whole history. This can't be undone.
          </p>
        ) : (
          <p>It disappears from the board along with its request history{pending.length ? ` and ${pending.length} pending request(s)` : ''}. This can't be undone.</p>
        )}
      </ConfirmDialog>
    </div>
  );
}
