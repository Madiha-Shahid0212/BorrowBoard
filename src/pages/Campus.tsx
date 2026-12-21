import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChartColumn } from 'lucide-react';
import { daysLate, isOverdue } from '../domain/rules';
import { daysBetween, localDateOf } from '../lib/dates';
import { plural } from '../lib/format';
import { useToday } from '../lib/useToday';
import { useBoard } from '../store/useBoard';
import { buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Section } from '../components/ui/Section';

interface Row {
  id: string;
  name: string;
  value: number;
}

function BarRows({ rows, unit, barClass }: { rows: Row[]; unit: string; barClass: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <Link to={`/item/${r.id}`} className="truncate text-ink underline-offset-4 hover:text-clay-deep hover:underline">
              {r.name}
            </Link>
            <span className="shrink-0 font-mono text-xs font-medium text-ink-soft">{plural(r.value, unit)}</span>
          </div>
          <div className="h-2 rounded bg-sand" aria-hidden>
            <div className={`h-2 rounded ${barClass}`} style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Campus() {
  const today = useToday();
  const items = useBoard((s) => s.items);
  const requests = useBoard((s) => s.requests);

  const stats = useMemo(() => {
    const out = requests.filter((r) => r.status === 'approved');
    const borrowed = new Map<string, number>();
    const late = new Map<string, number>();
    for (const r of requests) {
      if (r.status !== 'approved' && r.status !== 'returned') continue;
      borrowed.set(r.itemId, (borrowed.get(r.itemId) ?? 0) + 1);
      const days =
        r.status === 'approved' ? daysLate(r, today) : r.returnedAt ? Math.max(0, daysBetween(r.dueDate, localDateOf(r.returnedAt))) : 0;
      if (days > 0) late.set(r.itemId, Math.max(late.get(r.itemId) ?? 0, days));
    }
    const top = (m: Map<string, number>): Row[] =>
      items
        .filter((i) => (m.get(i.id) ?? 0) > 0)
        .map((i) => ({ id: i.id, name: i.name, value: m.get(i.id) ?? 0 }))
        .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
        .slice(0, 5);
    return {
      outNow: out.length,
      overdue: out.filter((r) => isOverdue(r, today)).length,
      mostBorrowed: top(borrowed),
      mostLate: top(late),
    };
  }, [items, requests, today]);

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-serif text-xl text-ink md:text-2xl">Campus</h1>
        <p className="mt-1 text-ink-soft">The whole campus ledger at a glance.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <Card className="p-4">
          <p className="text-sm text-ink-soft">Out right now</p>
          <p className="font-mono text-2xl font-medium text-st-lent">{stats.outNow}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-soft">Overdue</p>
          <p className="font-mono text-2xl font-medium text-st-overdue">{stats.overdue}</p>
        </Card>
      </div>

      <Section title="Most borrowed" hint="Loans so far, including ones already returned.">
        {stats.mostBorrowed.length === 0 ? (
          <EmptyState icon={ChartColumn} title="No loans yet" action={<Link to="/" className={buttonClass('secondary')}>Browse the board</Link>}>
            Once something is lent out, it shows up here.
          </EmptyState>
        ) : (
          <BarRows rows={stats.mostBorrowed} unit="loan" barClass="bg-clay" />
        )}
      </Section>

      <Section title="Most overdue" hint="Longest time an item stayed past its return date.">
        {stats.mostLate.length === 0 ? (
          <p className="text-sm text-ink-soft">Nothing has come back late. Shabash, campus.</p>
        ) : (
          <BarRows rows={stats.mostLate} unit="day late" barClass="bg-st-overdue" />
        )}
      </Section>
    </div>
  );
}
