import { useBoard } from './store/useBoard';

/** Phase 1 placeholder: proves the store, seed and tokens load. Replaced by the app shell in Phase 2. */
export default function App() {
  const users = useBoard((s) => s.users);
  const items = useBoard((s) => s.items);
  const currentUserId = useBoard((s) => s.currentUserId);
  const me = users.find((u) => u.id === currentUserId);

  return (
    <main className="mx-auto max-w-content p-8">
      <h1 className="font-serif text-2xl italic">BorrowBoard</h1>
      <p className="mt-2 text-ink-soft">
        Acting as <strong className="text-ink">{me?.name}</strong> ·{' '}
        <span className="font-mono">{items.length}</span> items ·{' '}
        <span className="font-mono">{users.length}</span> people
      </p>
    </main>
  );
}
