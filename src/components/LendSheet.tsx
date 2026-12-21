import { useState, type FormEvent } from 'react';
import { addDaysISO, formatShortDate } from '../lib/dates';
import { useToday } from '../lib/useToday';
import { useBoard } from '../store/useBoard';
import { toast } from '../store/useUi';
import type { Item } from '../domain/types';
import { DueDateField } from './DueDateField';
import { Button } from './ui/Button';
import { Field, Select, Textarea } from './ui/Field';
import { Modal } from './ui/Modal';

/** Owner shortcut: lend to someone in one step (past dates allowed → overdue at once). */
export function LendSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const today = useToday();
  const users = useBoard((s) => s.users);
  const requests = useBoard((s) => s.requests);
  const lendDirectly = useBoard((s) => s.lendDirectly);
  const others = users.filter((u) => u.id !== item.ownerId);
  // Pre-select someone who already asked for it, if anyone did.
  const asker = requests.find((r) => r.itemId === item.id && r.status === 'pending')?.borrowerId;
  const [borrowerId, setBorrowerId] = useState(asker ?? '');
  const [dueDate, setDueDate] = useState(() => addDaysISO(today, 7));
  const [note, setNote] = useState('');
  const [error, setError] = useState<{ borrower?: string; date?: string }>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!borrowerId) {
      setError({ borrower: 'Choose who you are lending it to.' });
      return;
    }
    const result = lendDirectly({ itemId: item.id, borrowerId, dueDate, note });
    if (!result.ok) {
      setError({ date: result.reason });
      return;
    }
    const name = users.find((u) => u.id === borrowerId)?.name ?? 'them';
    onClose();
    if (dueDate < today) {
      toast.success(`Lent to ${name} — already overdue`, {
        body: `It was due ${formatShortDate(dueDate)}, so it's flagged Overdue for you both. Mark it returned when it's back.`,
      });
    } else {
      toast.success(`Lent to ${name}, due ${formatShortDate(dueDate)}`, {
        body: "It's on your Lent out list. Mark it returned when it comes back.",
      });
    }
  };

  return (
    <Modal open onClose={onClose} title={`Lend “${item.name}”`} description="Hand it over in one step — no request needed.">
      {others.length === 0 ? (
        <p className="text-sm text-ink-soft">
          There's nobody else on the board yet. Add a person from the “Acting as” menu first.
        </p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-5">
          <Field label="Lend to" error={error.borrower}>
            {({ id, describedBy, invalid }) => (
              <Select
                id={id}
                value={borrowerId}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                onChange={(e) => {
                  setBorrowerId(e.target.value);
                  setError({});
                }}
              >
                <option value="">Choose a person…</option>
                {others.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <DueDateField
            value={dueDate}
            onChange={(v) => {
              setDueDate(v);
              setError({});
            }}
            error={error.date}
            pastHint="The loan will be flagged overdue straight away."
          />
          <Field label="Note (optional)">
            {({ id }) => (
              <Textarea id={id} value={note} maxLength={200} placeholder="e.g. Charger is in the side pocket." onChange={(e) => setNote(e.target.value)} />
            )}
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Lend it</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
