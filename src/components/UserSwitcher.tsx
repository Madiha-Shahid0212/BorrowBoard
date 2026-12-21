import { useState, type FormEvent } from 'react';
import { Check, ChevronDown, UserPlus } from 'lucide-react';
import { useBoard } from '../store/useBoard';
import { toast } from '../store/useUi';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { Input } from './ui/Field';
import { usePopover } from './ui/usePopover';

/** "Acting as Bilal" — one-click switch between people, or add a new one. No login. */
export function UserSwitcher() {
  const users = useBoard((s) => s.users);
  const currentUserId = useBoard((s) => s.currentUserId);
  const setCurrentUser = useBoard((s) => s.setCurrentUser);
  const addUser = useBoard((s) => s.addUser);
  const me = users.find((u) => u.id === currentUserId);
  const { open, setOpen, close, rootRef, triggerRef } = usePopover();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const reset = () => {
    setAdding(false);
    setName('');
    setError(undefined);
  };

  const pick = (id: string) => {
    setCurrentUser(id);
    const u = users.find((x) => x.id === id);
    close();
    reset();
    if (u && id !== currentUserId) toast.info(`Now acting as ${u.name}`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = addUser({ name });
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    const added = name.trim().replace(/\s+/g, ' ');
    close();
    reset();
    toast.success(`Added ${added}`, { body: `You're now acting as ${added}.` });
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          reset();
        }}
        className="flex min-h-11 items-center gap-2 rounded border border-line bg-card px-2 text-sm transition-colors duration-150 hover:bg-sand md:min-h-10 md:px-3"
      >
        <Avatar user={me} size="sm" />
        <span className="hidden text-ink-soft sm:inline">Acting as</span>
        <strong className="max-w-[9rem] truncate font-semibold text-ink">{me?.name.split(' ')[0] ?? 'Pick someone'}</strong>
        <ChevronDown aria-hidden size={16} className="text-ink-soft" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-72 animate-fade-in rounded-card border border-line bg-card p-1.5 shadow-sheet">
          <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium uppercase tracking-wide text-ink-faint">Switch person</p>
          <ul className="max-h-72 overflow-y-auto" aria-label="People">
            {users.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => pick(u.id)}
                  aria-current={u.id === currentUserId ? 'true' : undefined}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded px-2.5 text-left text-sm hover:bg-sand"
                >
                  <Avatar user={u} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-ink">{u.name}</span>
                    {u.dept && <span className="block truncate text-xs text-ink-soft">{u.dept}</span>}
                  </span>
                  {u.id === currentUserId && <Check aria-label="Current" size={16} className="text-clay" />}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-1 border-t border-line pt-1.5">
            {adding ? (
              <form onSubmit={submit} className="flex flex-col gap-2 p-1.5">
                <label htmlFor="new-person" className="text-sm font-medium text-ink">
                  New person's name
                </label>
                <Input
                  id="new-person"
                  autoFocus
                  value={name}
                  maxLength={40}
                  placeholder="e.g. Sana Malik"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'new-person-error' : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(undefined);
                  }}
                />
                {error && (
                  <p id="new-person-error" className="text-xs text-st-overdue">
                    {error}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button type="submit" size="sm" className="flex-1">
                    Add and switch
                  </Button>
                  <Button variant="ghost" size="sm" onClick={reset}>
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex min-h-11 w-full items-center gap-2.5 rounded px-2.5 text-left text-sm font-semibold text-clay hover:bg-sand"
              >
                <UserPlus aria-hidden size={18} />
                Add person
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
