import { addDaysISO, formatShortDate } from '../lib/dates';
import { useToday } from '../lib/useToday';
import { Field, Input } from './ui/Field';

const QUICK = [
  { label: 'Tomorrow', days: 1 },
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
] as const;

interface Props {
  value: string;
  onChange: (iso: string) => void;
  error?: string;
  /** Shown under the date: what happens if the date is in the past. */
  pastHint: string;
}

/** Return date with quick chips. Deliberately NO `min`: past dates are allowed. */
export function DueDateField({ value, onChange, error, pastHint }: Props) {
  const today = useToday();
  const isPast = value !== '' && value < today;
  return (
    <div className="flex flex-col gap-2">
      <Field
        label="Return by"
        error={error}
        hint={
          isPast ? (
            <span className="font-medium text-st-overdue">
              {formatShortDate(value)} is in the past. {pastHint}
            </span>
          ) : (
            'Past dates are allowed — the loan will show as overdue once approved.'
          )
        }
      >
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            type="date"
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            className="font-mono"
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick return dates">
        {QUICK.map((q) => {
          const iso = addDaysISO(today, q.days);
          const active = value === iso;
          return (
            <button
              key={q.label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(iso)}
              className={`min-h-11 rounded border px-3 text-sm transition-colors duration-150 md:min-h-9 ${
                active ? 'border-clay bg-blush text-clay-deep' : 'border-line bg-card text-ink-soft hover:bg-sand'
              }`}
            >
              {q.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
