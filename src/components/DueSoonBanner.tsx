import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Copy, MessageCircle } from 'lucide-react';
import { dueSoonLoans, dueSoonPhrase, nudgeMessage } from '../domain/reminders';
import type { BorrowRequest } from '../domain/types';
import { useToday } from '../lib/useToday';
import { useBoard } from '../store/useBoard';
import { notify } from '../store/useNotify';
import { toast } from '../store/useUi';
import { StatusStamp } from './StatusStamp';
import { Button, buttonClass } from './ui/Button';
import { Modal } from './ui/Modal';

function NudgeSheet({ loan, onClose }: { loan: BorrowRequest; onClose: () => void }) {
  const today = useToday();
  const users = useBoard((s) => s.users);
  const item = useBoard((s) => s.items.find((i) => i.id === loan.itemId));
  const first = (id: string) => users.find((u) => u.id === id)?.name.split(' ')[0] ?? 'there';
  const [message, setMessage] = useState(() =>
    nudgeMessage(first(loan.borrowerId), item?.name ?? 'item', loan.dueDate, today, first(loan.ownerId)),
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success('Message copied', { body: `Paste it to ${first(loan.borrowerId)} wherever you usually chat.` });
    } catch {
      toast.error("Couldn't copy", { body: 'Select the text and copy it manually.' });
    }
  };

  return (
    <Modal open onClose={onClose} title={`Nudge ${first(loan.borrowerId)}`} description="A friendly reminder — edit it if you like.">
      <label htmlFor="nudge-text" className="text-sm font-medium text-ink">
        Message
      </label>
      <textarea
        id="nudge-text"
        rows={5}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        className="mt-1.5 w-full rounded border border-line bg-card px-3 py-2 text-base text-ink hover:border-ink-faint focus-visible:border-clay"
      />
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" icon={Copy} onClick={copy}>
          Copy
        </Button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('primary')}
          onClick={() =>
            notify({
              kind: 'nudge',
              itemId: loan.itemId,
              slip: `Nudge sent to ${first(loan.borrowerId)} about ${item?.name ?? 'the item'} · pick them in WhatsApp and hit send`,
              notes: [{ to: loan.borrowerId, text: `${first(loan.ownerId)} nudged you about ${item?.name ?? 'an item'} · ${dueSoonPhrase(loan.dueDate, today)}` }],
            })
          }
        >
          <MessageCircle aria-hidden size={16} strokeWidth={2} />
          Send on WhatsApp
        </a>
      </div>
    </Modal>
  );
}

/** Loans due in ≤ 2 days or overdue, for owner and borrower; owners can nudge. */
export function DueSoonBanner() {
  const today = useToday();
  const meId = useBoard((s) => s.currentUserId);
  const requests = useBoard((s) => s.requests);
  const items = useBoard((s) => s.items);
  const [nudging, setNudging] = useState<BorrowRequest | null>(null);
  const loans = useMemo(() => dueSoonLoans(requests, meId, today), [requests, meId, today]);

  if (loans.length === 0) return null;
  return (
    <section aria-label="Due soon" className="rounded-card border border-st-requested bg-st-requested-bg p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-st-requested">
        <BellRing aria-hidden size={16} /> Heads up — due soon
      </h2>
      <ul className="mt-2 flex flex-col gap-2">
        {loans.map((l) => {
          const name = items.find((i) => i.id === l.itemId)?.name ?? 'An item';
          const late = l.dueDate < today;
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <StatusStamp tone={late ? 'overdue' : 'lent'} text={late ? 'Overdue' : 'Due soon'} tilted={false} />
              <span className="min-w-0 flex-1 text-sm text-ink">
                <Link to={`/item/${l.itemId}`} className="font-medium underline-offset-4 hover:underline">
                  {name}
                </Link>{' '}
                {dueSoonPhrase(l.dueDate, today)}
                {l.borrowerId === meId ? ' — a quick return keeps lending friendly.' : ''}
              </span>
              {l.ownerId === meId && (
                <Button variant="secondary" size="sm" icon={BellRing} onClick={() => setNudging(l)}>
                  Nudge
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {nudging && <NudgeSheet key={nudging.id} loan={nudging} onClose={() => setNudging(null)} />}
    </section>
  );
}
