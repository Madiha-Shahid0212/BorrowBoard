import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Inbox as InboxIcon, Send } from 'lucide-react';
import { isOverdue } from '../domain/rules';
import { useToday } from '../lib/useToday';
import { useBoard } from '../store/useBoard';
import { useMe } from '../store/selectors';
import { DecisionButtons, LoanRow, RequestRow } from '../components/Rows';
import { buttonClass } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Section } from '../components/ui/Section';

export default function Inbox() {
  const today = useToday();
  const me = useMe();
  const meId = useBoard((s) => s.currentUserId);
  const requests = useBoard((s) => s.requests);

  const { incoming, overdue, outgoing } = useMemo(() => {
    const newest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt);
    return {
      incoming: requests.filter((r) => r.status === 'pending' && r.ownerId === meId).sort(newest),
      overdue: requests
        .filter((r) => isOverdue(r, today) && (r.ownerId === meId || r.borrowerId === meId))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      outgoing: requests
        .filter((r) => r.borrowerId === meId)
        .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || newest(a, b))
        .slice(0, 12),
    };
  }, [requests, meId, today]);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-serif text-xl text-ink md:text-2xl">Inbox</h1>
        <p className="mt-1 text-ink-soft">Requests for {me ? `${me.name.split(' ')[0]}'s` : 'your'} things, and how your own requests are going.</p>
      </header>

      {overdue.length > 0 && (
        <Section title="Overdue" count={overdue.length} hint="Past their return date and not back yet.">
          <ul className="flex flex-col gap-3">
            {overdue.map((r) => (
              <li key={r.id}>
                <LoanRow loan={r} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Waiting for you" count={incoming.length} hint={incoming.length ? 'Approve to lend it out — any other requests for the same item are declined automatically.' : undefined}>
        {incoming.length === 0 ? (
          <EmptyState icon={InboxIcon} title="No requests to decide" action={<Link to="/my-stuff?tab=items" className={buttonClass('secondary')}>See my items</Link>}>
            When someone asks to borrow one of your things, it shows up here.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {incoming.map((r) => (
              <li key={r.id}>
                <RequestRow request={r} actions={<DecisionButtons request={r} />} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Your requests" count={outgoing.length} hint={outgoing.length ? `${outgoing.filter((r) => r.status === 'pending').length} still pending` : undefined}>
        {outgoing.length === 0 ? (
          <EmptyState icon={Send} title="You haven't asked for anything yet" action={<Link to="/" className={buttonClass('secondary')}>Browse the board</Link>}>
            Find something on the board and tap Request.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {outgoing.map((r) => (
              <li key={r.id}>
                <RequestRow request={r} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
