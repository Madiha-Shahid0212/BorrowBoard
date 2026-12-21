import { Link } from 'react-router-dom';
import { ChartColumn } from 'lucide-react';
import { buttonClass } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

/** Placeholder until the Campus stats stretch feature is built. */
export default function Campus() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-serif text-xl text-ink md:text-2xl">Campus</h1>
        <p className="mt-1 text-ink-soft">The whole campus ledger at a glance.</p>
      </header>
      <EmptyState
        icon={ChartColumn}
        title="Campus stats are on their way"
        action={
          <Link to="/" className={buttonClass('secondary')}>
            Browse the board
          </Link>
        }
      >
        Most borrowed, most overdue and what's out right now will live here. Until then, the board shows every item's status.
      </EmptyState>
    </div>
  );
}
