import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, CornerDownLeft, X } from 'lucide-react';
import { daysBetween, formatShortDate, localDateOf } from '../lib/dates';
import { dueText, plural, requestTone, timeAgo } from '../lib/format';
import { useToday } from '../lib/useToday';
import { isOverdue } from '../domain/rules';
import type { BorrowRequest, ID } from '../domain/types';
import { useBoard } from '../store/useBoard';
import { notify } from '../store/useNotify';
import { toast } from '../store/useUi';
import { StatusStamp } from './StatusStamp';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Field, Textarea } from './ui/Field';
import { Modal } from './ui/Modal';

function useNames() {
  const users = useBoard((s) => s.users);
  const meId = useBoard((s) => s.currentUserId);
  const user = (id: ID) => users.find((u) => u.id === id);
  const first = (id: ID) => user(id)?.name.split(' ')[0] ?? 'Someone';
  return { user, first, meId };
}

function ItemLink({ itemId }: { itemId: ID }) {
  const item = useBoard((s) => s.items.find((i) => i.id === itemId));
  if (!item) return <span className="font-serif text-lg text-ink-soft">Removed item</span>;
  return (
    <Link to={`/item/${item.id}`} className="font-serif text-lg leading-snug text-ink underline-offset-4 hover:text-clay-deep hover:underline">
      {item.name}
    </Link>
  );
}

function RowShell({ avatarId, children, actions }: { avatarId: ID; children: ReactNode; actions?: ReactNode }) {
  const { user } = useNames();
  return (
    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 gap-3">
        <Avatar user={user(avatarId)} size="lg" />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">{actions}</div>}
    </Card>
  );
}

/* ───────────────────────────── Owner decisions ──────────────────────────── */

export function DecisionButtons({ request }: { request: BorrowRequest }) {
  const approveRequest = useBoard((s) => s.approveRequest);
  const declineRequest = useBoard((s) => s.declineRequest);
  const requests = useBoard((s) => s.requests);
  const items = useBoard((s) => s.items);
  const today = useToday();
  const { first } = useNames();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const borrower = first(request.borrowerId);

  const itemName = items.find((i) => i.id === request.itemId)?.name ?? 'an item';
  const owner = first(request.ownerId);

  const approve = () => {
    const others = requests.filter((r) => r.itemId === request.itemId && r.status === 'pending' && r.id !== request.id);
    const result = approveRequest(request.id);
    if (!result.ok) return toast.error("Couldn't approve", { body: result.reason });
    const due = `due ${formatShortDate(request.dueDate)}${request.dueDate < today ? ' — already overdue' : ''}`;
    notify({
      kind: 'approved',
      itemId: request.itemId,
      slip: `${owner} approved ${borrower}'s request for ${itemName} · ${due}${others.length ? ` · ${plural(others.length, 'other request')} declined` : ''}`,
      notes: [
        { to: request.borrowerId, text: `${owner} approved your request for ${itemName} · ${due}` },
        // Everyone else who asked hears it was lent out (their requests were auto-declined).
        ...others.map((r) => ({ to: r.borrowerId, text: `${itemName} was lent to ${borrower}, so your request was declined` })),
      ],
    });
  };

  const decline = () => {
    const result = declineRequest(request.id, reason);
    setDeclining(false);
    if (!result.ok) return toast.error("Couldn't decline", { body: result.reason });
    notify({
      kind: 'declined',
      itemId: request.itemId,
      slip: `${owner} declined ${borrower}'s request for ${itemName}`,
      notes: [{ to: request.borrowerId, text: `${owner} declined your request for ${itemName}` }],
    });
  };

  return (
    <>
      <Button icon={Check} onClick={approve}>
        Approve
      </Button>
      <Button variant="secondary" icon={X} onClick={() => setDeclining(true)}>
        Decline
      </Button>
      <Modal open={declining} onClose={() => setDeclining(false)} title={`Decline ${borrower}'s request?`} variant="dialog">
        <Field label="Reason (optional)" hint={`${borrower} will see this.`}>
          {({ id, describedBy }) => (
            <Textarea
              id={id}
              data-autofocus
              value={reason}
              maxLength={140}
              aria-describedby={describedBy}
              placeholder="e.g. I need it myself this week."
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </Field>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setDeclining(false)}>
            Keep it pending
          </Button>
          <Button variant="danger" onClick={decline}>
            Decline request
          </Button>
        </div>
      </Modal>
    </>
  );
}

export function useMarkReturned() {
  const markReturned = useBoard((s) => s.markReturned);
  const items = useBoard((s) => s.items);
  return (itemId: ID, borrowerId: ID) => {
    const result = markReturned(itemId);
    if (!result.ok) return toast.error("Couldn't mark it returned", { body: result.reason });
    const name = items.find((i) => i.id === itemId)?.name ?? 'The item';
    notify({ kind: 'returned', itemId, slip: `${name} was marked returned`, notes: [{ to: borrowerId, text: `${name} was marked returned` }] });
  };
}

export function ReturnButton({ loan }: { loan: BorrowRequest }) {
  const markReturned = useMarkReturned();
  return (
    <Button icon={CornerDownLeft} onClick={() => markReturned(loan.itemId, loan.borrowerId)}>
      Mark returned
    </Button>
  );
}

/* ─────────────────────────────────── Rows ───────────────────────────────── */

/** A request seen by its owner ("Bilal wants…") or its borrower ("You asked Ayesha…"). */
export function RequestRow({ request, actions, showItem = true }: { request: BorrowRequest; actions?: ReactNode; showItem?: boolean }) {
  const today = useToday();
  const { first, meId } = useNames();
  const asOwner = request.ownerId === meId;
  const { tone, label } = requestTone(request.status, isOverdue(request, today));
  const pastDate = request.status === 'pending' && request.dueDate < today;

  return (
    <RowShell avatarId={asOwner ? request.borrowerId : request.ownerId} actions={actions}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {showItem && <ItemLink itemId={request.itemId} />}
        <StatusStamp tone={tone} text={label} tilted={false} />
      </div>
      <p className="mt-0.5 text-sm text-ink-soft">
        {asOwner ? (
          <>
            <strong className="font-semibold text-ink">{first(request.borrowerId)}</strong> wants to borrow it
          </>
        ) : (
          <>You asked {first(request.ownerId)}</>
        )}{' '}
        until <span className="font-mono text-xs font-medium text-ink">{formatShortDate(request.dueDate)}</span> ·{' '}
        <span className="text-ink-faint">{timeAgo(request.createdAt)}</span>
      </p>
      {pastDate && <p className="mt-1 text-xs text-st-overdue">That date has passed — it will show as overdue as soon as it's approved.</p>}
      {request.note && <p className="mt-1.5 border-l-2 border-line pl-3 text-sm italic text-ink-soft">“{request.note}”</p>}
      {request.status === 'declined' && request.declineReason && (
        <p className="mt-1 text-xs text-ink-soft">Reason: {request.declineReason}</p>
      )}
    </RowShell>
  );
}

/** An active or past loan, from the owner's or the borrower's side. */
export function LoanRow({ loan, actions }: { loan: BorrowRequest; actions?: ReactNode }) {
  const today = useToday();
  const { first, meId } = useNames();
  const asOwner = loan.ownerId === meId;
  const overdue = isOverdue(loan, today);
  const returned = loan.status === 'returned' && loan.returnedAt;

  let when: ReactNode;
  if (returned) {
    const late = daysBetween(loan.dueDate, localDateOf(loan.returnedAt ?? ''));
    when = (
      <>
        Returned <span className="font-mono text-xs font-medium text-ink">{formatShortDate(localDateOf(loan.returnedAt ?? ''))}</span> ·{' '}
        <span className={late > 0 ? 'text-st-overdue' : 'text-st-available'}>{late > 0 ? `${plural(late, 'day')} late` : 'on time'}</span>
      </>
    );
  } else {
    when = (
      <>
        Due <span className="font-mono text-xs font-medium text-ink">{formatShortDate(loan.dueDate)}</span>
        {/* Overdue rows already say "N days late" in the stamp and the note below. */}
        {!overdue && (
          <>
            {' · '}
            <span className="font-mono text-xs font-medium text-ink-soft">{dueText(loan.dueDate, today)}</span>
          </>
        )}
      </>
    );
  }

  return (
    <RowShell
      avatarId={asOwner ? loan.borrowerId : loan.ownerId}
      actions={actions ?? (asOwner && !returned ? <ReturnButton loan={loan} /> : undefined)}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <ItemLink itemId={loan.itemId} />
        {returned ? (
          <StatusStamp tone="returned" tilted={false} />
        ) : overdue ? (
          <StatusStamp tone="overdue" text={`${plural(daysBetween(loan.dueDate, today), 'day')} late`} tilted={false} />
        ) : (
          <StatusStamp tone="lent" text="Lent out" tilted={false} />
        )}
      </div>
      <p className="mt-0.5 text-sm text-ink-soft">
        {asOwner ? <>Lent to {first(loan.borrowerId)}</> : <>Borrowed from {first(loan.ownerId)}</>} · {when}
      </p>
      {overdue && !asOwner && (
        <p className="mt-1.5 text-sm text-st-overdue">
          This was due {plural(daysBetween(loan.dueDate, today), 'day')} ago. A quick return keeps lending on campus friendly.
        </p>
      )}
      {overdue && asOwner && (
        <p className="mt-1.5 text-sm text-st-overdue">
          {first(loan.borrowerId)} is {plural(daysBetween(loan.dueDate, today), 'day')} late. A friendly reminder usually does it.
        </p>
      )}
    </RowShell>
  );
}
