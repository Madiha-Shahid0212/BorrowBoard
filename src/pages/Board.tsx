import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageOpen, Plus, SearchX } from 'lucide-react';
import { filterItems, isCategory } from '../domain/rules';
import { CATEGORIES, type Category } from '../domain/types';
import { CATEGORY_ICONS, plural } from '../lib/format';
import { useToday } from '../lib/useToday';
import { buildItemView } from '../store/selectors';
import { useBoard } from '../store/useBoard';
import { useUi } from '../store/useUi';
import { ItemCard } from '../components/ItemCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded border px-3 text-sm transition-colors duration-150 md:min-h-9 ${
        active ? 'border-ink bg-ink text-card' : 'border-line bg-card text-ink-soft hover:bg-sand hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

export default function Board() {
  const today = useToday();
  const items = useBoard((s) => s.items);
  const requests = useBoard((s) => s.requests);
  const openSheet = useUi((s) => s.openSheet);
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const rawCat = params.get('cat');
  const category: Category | null = rawCat && isCategory(rawCat) ? rawCat : null;
  const availableOnly = params.get('avail') === '1';
  const filtered = Boolean(q || category || availableOnly);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const views = useMemo(() => {
    const visible = filterItems(items, { q, category, availableOnly }, requests, today);
    return [...visible]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => buildItemView(item, requests, today));
  }, [items, requests, today, q, category, availableOnly]);

  const summary = useMemo(() => {
    const all = items.map((i) => buildItemView(i, requests, today));
    return {
      out: all.filter((v) => v.status === 'lent' || v.status === 'overdue').length,
      overdue: all.filter((v) => v.status === 'overdue').length,
    };
  }, [items, requests, today]);

  const listButton = (
    <Button icon={Plus} onClick={() => openSheet({ kind: 'item-form' })}>
      List an item
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-xl text-ink md:text-2xl">The board</h1>
          <p className="mt-1 text-ink-soft">
            Everything lendable on campus.{' '}
            <span className="font-mono text-sm text-ink">{summary.out}</span> out right now
            {summary.overdue > 0 && (
              <>
                , <span className="font-mono text-sm text-st-overdue">{summary.overdue}</span>{' '}
                <span className="text-st-overdue">overdue</span>
              </>
            )}
            .
          </p>
        </div>
        {listButton}
      </header>

      <section aria-label="Filters" className="flex flex-col gap-3">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={category === null} onClick={() => setParam('cat', null)}>
            All
          </Chip>
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c];
            return (
              <Chip key={c} active={category === c} onClick={() => setParam('cat', category === c ? null : c)}>
                <Icon aria-hidden size={15} strokeWidth={1.75} />
                {c}
              </Chip>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            role="switch"
            aria-checked={availableOnly}
            onClick={() => setParam('avail', availableOnly ? null : '1')}
            className="inline-flex min-h-11 items-center gap-2.5 text-sm text-ink md:min-h-9"
          >
            <span
              aria-hidden
              className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors duration-150 ${
                availableOnly ? 'border-st-available bg-st-available' : 'border-line bg-sand'
              }`}
            >
              <span
                className={`absolute size-3.5 rounded-full bg-card transition-transform duration-150 ${availableOnly ? 'translate-x-[18px]' : 'translate-x-[2px]'}`}
              />
            </span>
            Available now
          </button>
          <p className="text-sm text-ink-soft" aria-live="polite">
            {filtered ? (
              <>
                <span className="font-mono text-ink">{views.length}</span> of {plural(items.length, 'item')}
                {q && <> matching “{q}”</>}
              </>
            ) : (
              <>
                <span className="font-mono text-ink">{items.length}</span> {items.length === 1 ? 'item' : 'items'}
              </>
            )}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => setParams(new URLSearchParams(), { replace: true })}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-clay hover:text-clay-deep md:min-h-9"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {items.length === 0 ? (
        <EmptyState icon={PackageOpen} title="The board is empty" action={listButton}>
          List the first thing you can lend — a calculator, a lab coat, an umbrella.
        </EmptyState>
      ) : views.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Nothing matches"
          action={
            <Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Clear filters
            </Button>
          }
        >
          {q ? `No item called “${q}”` : 'No items'}
          {category ? ` in ${category}` : ''}
          {availableOnly ? ' that’s available right now' : ''}. Try another search, or list it yourself.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {views.map((v) => (
            <li key={v.item.id} className="flex">
              <div className="flex w-full flex-col [&>*]:flex-1">
                <ItemCard view={v} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
