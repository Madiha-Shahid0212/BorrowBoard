import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDaysISO, formatShortDate } from '../lib/dates';
import { useToday } from '../lib/useToday';
import { useBoard } from '../store/useBoard';
import { useMe, useUser } from '../store/selectors';
import { notify } from '../store/useNotify';
import { toast } from '../store/useUi';
import type { Item } from '../domain/types';
import { DueDateField } from './DueDateField';
import { Button } from './ui/Button';
import { Field, Textarea } from './ui/Field';
import { Modal } from './ui/Modal';

/** Borrower asks the owner for an item, with a return date (past allowed) and a note. */
export function RequestSheet({ item, onClose }: { item: Item; onClose: () => void }) {
  const today = useToday();
  const owner = useUser(item.ownerId);
  const me = useMe();
  const requestItem = useBoard((s) => s.requestItem);
  const setCurrentUser = useBoard((s) => s.setCurrentUser);
  const [dueDate, setDueDate] = useState(() => addDaysISO(today, 3));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const navigate = useNavigate();
  const ownerFirst = owner?.name.split(' ')[0] ?? 'the owner';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = requestItem({ itemId: item.id, dueDate, note });
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    onClose();
    const meFirst = me?.name.split(' ')[0] ?? 'Someone';
    const by = `return by ${formatShortDate(dueDate)}`;
    notify({
      kind: 'request',
      itemId: item.id,
      slip: `${meFirst} requested ${ownerFirst}'s ${item.name} · ${by}`,
      notes: [{ to: item.ownerId, text: `${meFirst} requested your ${item.name} · ${by}` }],
      action: {
        label: `Switch to ${ownerFirst} to approve`,
        run: () => {
          setCurrentUser(item.ownerId);
          navigate('/inbox');
          toast.info(`Now acting as ${owner?.name ?? ownerFirst}`, { body: 'The request is at the top of the Inbox.' });
        },
      },
    });
  };

  return (
    <Modal open onClose={onClose} title={`Borrow “${item.name}”`} description={<>From {owner?.name ?? 'the owner'}. They'll approve or decline it.</>}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <DueDateField
          value={dueDate}
          onChange={(v) => {
            setDueDate(v);
            setError(undefined);
          }}
          error={error}
          pastHint="Once approved, the loan will show as overdue straight away."
        />
        <Field label={`Note for ${ownerFirst} (optional)`}>
          {({ id }) => (
            <Textarea
              id={id}
              value={note}
              maxLength={200}
              placeholder="e.g. Need it for Thursday's quiz, will return right after."
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Send request</Button>
        </div>
      </form>
    </Modal>
  );
}
