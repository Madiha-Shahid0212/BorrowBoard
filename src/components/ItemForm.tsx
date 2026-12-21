import { useState, type FormEvent } from 'react';
import { MAX_NAME, validateItemName } from '../domain/rules';
import { CATEGORIES, CONDITIONS, type Category, type Condition, type Item } from '../domain/types';
import { useBoard } from '../store/useBoard';
import { toast, useUi } from '../store/useUi';
import { Button } from './ui/Button';
import { Field, Input, Select, Textarea } from './ui/Field';
import { Modal } from './ui/Modal';

/** List a new item (owned by whoever is acting), or edit one (owner only). */
export function ItemForm({ item, onClose }: { item?: Item; onClose: () => void }) {
  const users = useBoard((s) => s.users);
  const currentUserId = useBoard((s) => s.currentUserId);
  const addItem = useBoard((s) => s.addItem);
  const editItem = useBoard((s) => s.editItem);
  const openSheet = useUi((s) => s.openSheet);

  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState<Category | ''>(item?.category ?? '');
  const [condition, setCondition] = useState<Condition | ''>(item?.condition ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [errors, setErrors] = useState<{ name?: string; category?: string; form?: string }>({});

  // The owner is always whoever is acting (or the item's existing owner when editing); there's no picker.
  const ownerId = item?.ownerId ?? currentUserId;
  const owner = users.find((u) => u.id === ownerId);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const nameCheck = validateItemName(name);
    const next = {
      name: nameCheck.ok ? undefined : nameCheck.reason,
      category: category ? undefined : 'Pick a category so people can filter for it.',
    };
    if (next.name || next.category || !category) {
      setErrors(next);
      return;
    }
    const input = { name, category, ownerId, condition: condition || undefined, description };
    const result = item ? editItem(item.id, input) : addItem(input);
    if (!result.ok) {
      setErrors({ form: result.reason });
      return;
    }
    onClose();
    const trimmed = name.trim();
    if (item) {
      toast.success('Changes saved', { body: `“${trimmed}” is up to date.` });
      return;
    }
    toast.success(`Listed “${trimmed}”`, {
      body: `Listed under ${owner?.name ?? 'you'}. It’s on the board for everyone to request — or lend it to someone directly.`,
      action: { label: 'Lend it now', run: () => openSheet({ kind: 'lend', itemId: result.id }) },
    });
  };

  return (
    <Modal open onClose={onClose} title={item ? 'Edit item' : 'List an item'} description={item ? undefined : 'Something you’re happy to lend on campus.'}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Item name" error={errors.name}>
          {({ id, describedBy, invalid }) => (
            <Input
              id={id}
              data-autofocus
              value={name}
              maxLength={MAX_NAME}
              placeholder="e.g. Casio fx-991ES Plus"
              aria-describedby={describedBy}
              aria-invalid={invalid}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((x) => ({ ...x, name: undefined, form: undefined }));
              }}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" error={errors.category}>
            {({ id, describedBy, invalid }) => (
              <Select
                id={id}
                value={category}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                onChange={(e) => {
                  setCategory(e.target.value as Category);
                  setErrors((x) => ({ ...x, category: undefined }));
                }}
              >
                <option value="">Choose…</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Condition (optional)">
            {({ id }) => (
              <Select id={id} value={condition} onChange={(e) => setCondition(e.target.value as Condition | '')}>
                <option value="">Not specified</option>
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label="Description (optional)">
          {({ id }) => (
            <Textarea
              id={id}
              value={description}
              maxLength={300}
              placeholder="Anything a borrower should know — size, what's included, care tips."
              onChange={(e) => setDescription(e.target.value)}
            />
          )}
        </Field>
        {errors.form && (
          <p role="alert" className="rounded border border-st-overdue bg-st-overdue-bg px-3 py-2 text-sm text-st-overdue">
            {errors.form}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{item ? 'Save changes' : 'List item'}</Button>
        </div>
      </form>
    </Modal>
  );
}
