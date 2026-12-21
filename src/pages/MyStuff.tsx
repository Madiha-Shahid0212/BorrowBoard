import { useMemo, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, CircleCheck, Package, Send } from 'lucide-react';
import { isOverdue } from '../domain/rules';
import type { BorrowRequest } from '../domain/types';
import { useToday } from '../lib/useToday';
import { buildItemView } from '../store/selectors';
import { useBoard } from '../store/useBoard';
import { useUi } from '../store/useUi';
import { DueSoonBanner } from '../components/DueSoonBanner';
import { ItemCard } from '../components/ItemCard';
import { LoanRow, RequestRow } from '../components/Rows';
import { Button, buttonClass } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

const TABS = [
  { key: 'lent', label: 'Lent out' },
  { key: 'borrowed', label: 'Borrowed' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'items', label: 'My items' },
  { key: 'requests', label: 'My requests' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const byDue = (a: BorrowRequest, b: BorrowRequest) => a.dueDate.localeCompare(b.dueDate);
const byReturned = (a: BorrowRequest, b: BorrowRequest) => (b.returnedAt ?? '').localeCompare(a.returnedAt ?? '');

function LoanList({ loans }: { loans: BorrowRequest[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {loans.map((l) => (
        <li key={l.id}>
          <LoanRow loan={l} />
        </li>
      ))}
    </ul>
  );
}

/** Returned loans: history, collapsed so it never reads as "still borrowed". */
function PastLoans({ loans }: { loans: BorrowRequest[] }) {
  if (loans.length === 0) return null;
  return (
    <details className="group rounded-card border border-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden size={16} className="transition-transform duration-150 group-open:rotate-90" />
        Past loans <span className="font-mono text-xs">{loans.length}</span>
        <span className="font-normal text-ink-faint">· returned, kept for the record</span>
      </summary>
      <div className="px-3 pb-3">
        <LoanList loans={loans} />
      </div>
    </details>
  );
}

export default function MyStuff() {
  const today = useToday();
  const meId = useBoard((s) => s.currentUserId);
  const items = useBoard((s) => s.items);
  const requests = useBoard((s) => s.requests);
  const openSheet = useUi((s) => s.openSheet);
  const [params, setParams] = useSearchParams();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const data = useMemo(() => {
    const active = requests.filter((r) => r.status === 'approved');
    const returned = requests.filter((r) => r.status === 'returned');
    return {
      lent: active.filter((r) => r.ownerId === meId).sort(byDue),
      lentPast: returned.filter((r) => r.ownerId === meId).sort(byReturned),
      borrowed: active.filter((r) => r.borrowerId === meId).sort(byDue),
      borrowedPast: returned.filter((r) => r.borrowerId === meId).sort(byReturned),
      overdue: active.filter((r) => isOverdue(r, today) && (r.ownerId === meId || r.borrowerId === meId)).sort(byDue),
      items: items
        .filter((i) => i.ownerId === meId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((i) => buildItemView(i, requests, today)),
      requests: requests
        .filter((r) => r.borrowerId === meId)
        .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending') || b.createdAt.localeCompare(a.createdAt)),
    };
  }, [requests, items, meId, today]);

  const counts: Record<TabKey, number> = {
    lent: data.lent.length,
    borrowed: data.borrowed.length,
    overdue: data.overdue.length,
    items: data.items.length,
    requests: data.requests.filter((r) => r.status === 'pending').length,
  };

  // No tab in the URL: open the first one that has something in it.
  const fromUrl = TABS.find((t) => t.key === params.get('tab'))?.key;
  const fallback = (['overdue', 'borrowed', 'lent', 'requests', 'items'] as const).find((k) => counts[k] > 0) ?? 'items';
  const tab: TabKey = fromUrl ?? fallback;

  const select = (key: TabKey) => setParams({ tab: key }, { replace: true });
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex((t) => t.key === tab);
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    if (!next) return;
    select(next.key);
    tabRefs.current[next.key]?.focus();
  };

  const browse = (
    <Link to="/" className={buttonClass('secondary')}>
      Browse the board
    </Link>
  );
  const listButton = <Button onClick={() => openSheet({ kind: 'item-form' })}>List an item</Button>;

  let panel: ReactNode;
  switch (tab) {
    case 'lent':
      panel = (
        <>
          {data.lent.length === 0 ? (
            <EmptyState icon={ArrowUpRight} title="Nothing lent out right now" action={data.items.length ? <Button onClick={() => select('items')}>Lend one of my items</Button> : listButton}>
              When you lend something, it shows here with who has it and when it's due.
            </EmptyState>
          ) : (
            <LoanList loans={data.lent} />
          )}
          <PastLoans loans={data.lentPast} />
        </>
      );
      break;
    case 'borrowed':
      panel = (
        <>
          {data.borrowed.length === 0 ? (
            <EmptyState icon={ArrowDownLeft} title="Nothing borrowed right now" action={browse}>
              Need a calculator before the quiz? Browse the board.
            </EmptyState>
          ) : (
            <LoanList loans={data.borrowed} />
          )}
          <PastLoans loans={data.borrowedPast} />
        </>
      );
      break;
    case 'overdue':
      panel =
        data.overdue.length === 0 ? (
          <EmptyState icon={CircleCheck} title="Nothing overdue" action={browse}>
            Everything you've lent or borrowed is within its return date. Shabash!
          </EmptyState>
        ) : (
          <LoanList loans={data.overdue} />
        );
      break;
    case 'items':
      panel =
        data.items.length === 0 ? (
          <EmptyState icon={Package} title="You haven't listed anything yet" action={listButton}>
            A spare calculator or lab coat can save someone's day.
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map((v) => (
              <li key={v.item.id} className="flex [&>*]:flex-1">
                <ItemCard view={v} />
              </li>
            ))}
          </ul>
        );
      break;
    case 'requests':
      panel =
        data.requests.length === 0 ? (
          <EmptyState icon={Send} title="No requests yet" action={browse}>
            Find something on the board and tap Request — the owner gets it in their Inbox.
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.requests.map((r) => (
              <li key={r.id}>
                <RequestRow request={r} />
              </li>
            ))}
          </ul>
        );
      break;
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-serif text-xl text-ink md:text-2xl">My Stuff</h1>
        <p className="mt-1 text-ink-soft">What you've lent, what you've borrowed, and what's overdue.</p>
      </header>

      <DueSoonBanner />

      <div role="tablist" aria-label="My Stuff" onKeyDown={onKey} className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
        {TABS.map((t) => {
          const active = t.key === tab;
          const alert = t.key === 'overdue' && counts.overdue > 0;
          return (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[t.key] = el;
              }}
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={active}
              aria-controls="mystuff-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => select(t.key)}
              className={`-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors duration-150 ${
                active ? 'border-clay text-ink' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 font-mono text-[11px] leading-5 ${
                  alert ? 'bg-st-overdue-bg text-st-overdue' : 'bg-sand text-ink-soft'
                }`}
              >
                {counts[t.key]}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id="mystuff-panel" aria-labelledby={`tab-${tab}`} className="flex flex-col gap-8">
        {panel}
      </div>
    </div>
  );
}
