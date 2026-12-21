import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bell, BellRing, Check, CornerDownLeft, Hourglass, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react';
import { timeAgo } from '../lib/format';
import { useBoard } from '../store/useBoard';
import { useNotify, type NoticeKind, type Slip } from '../store/useNotify';
import { usePopover } from './ui/usePopover';

const KIND: Record<NoticeKind, { icon: LucideIcon; ink: string }> = {
  request: { icon: Hourglass, ink: 'text-st-requested' },
  approved: { icon: Check, ink: 'text-st-available' },
  declined: { icon: X, ink: 'text-st-declined' },
  lent: { icon: ArrowUpRight, ink: 'text-st-lent' },
  returned: { icon: CornerDownLeft, ink: 'text-st-returned' },
  nudge: { icon: BellRing, ink: 'text-st-requested' },
};

const when = (at: string) => (Date.now() - new Date(at).getTime() < 60_000 ? 'just now' : timeAgo(at));

const iconButton =
  'relative inline-flex size-11 items-center justify-center rounded text-ink-soft transition-colors duration-150 hover:bg-sand hover:text-ink md:size-10';

/* ───────────────────────────── Slip panel ───────────────────────────── */

function SlipCard({ slip }: { slip: Slip }) {
  const dismiss = useNotify((s) => s.dismissSlip);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => dismiss(slip.id), 4000);
    return () => clearTimeout(t);
  }, [paused, slip.id, dismiss]);

  const { icon: Icon, ink } = KIND[slip.kind];
  return (
    <div
      className="slip-in pointer-events-auto flex w-full items-start gap-3 rounded-card border border-line bg-card p-3 pr-2 shadow-sheet"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span aria-hidden className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded bg-sand ${ink}`}>
        <Icon size={15} strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink">{slip.text}</p>
        <p className="mt-0.5 font-mono text-xs text-ink-faint">just now</p>
        {slip.action && (
          <button
            type="button"
            className="mt-1 min-h-9 text-sm font-semibold text-clay underline-offset-4 hover:text-clay-deep hover:underline"
            onClick={() => {
              slip.action?.run();
              dismiss(slip.id);
            }}
          >
            {slip.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Close notification"
        className="inline-flex size-8 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-sand hover:text-ink"
        onClick={() => dismiss(slip.id)}
      >
        <X aria-hidden size={16} />
      </button>
    </div>
  );
}

export function SlipPanel() {
  const slips = useNotify((s) => s.slips);
  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col gap-2 md:inset-x-auto md:right-6 md:top-20 md:w-96"
    >
      {slips.map((s) => (
        <SlipCard key={s.id} slip={s} />
      ))}
    </div>
  );
}

/* ───────────────────────────── Top bar controls ───────────────────────────── */

export function SoundToggle({ className = '' }: { className?: string }) {
  const muted = useNotify((s) => s.muted);
  const toggle = useNotify((s) => s.toggleMute);
  const label = muted ? 'Turn notification sound on' : 'Mute notification sound';
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={muted} onClick={toggle} className={`${iconButton} ${className}`}>
      {muted ? <VolumeX aria-hidden size={18} strokeWidth={1.75} /> : <Volume2 aria-hidden size={18} strokeWidth={1.75} />}
    </button>
  );
}

export function NotificationBell() {
  const meId = useBoard((s) => s.currentUserId);
  const notices = useNotify((s) => s.notices);
  const lastRead = useNotify((s) => s.lastRead[meId] ?? '');
  const markRead = useNotify((s) => s.markRead);
  const { open, setOpen, rootRef, triggerRef } = usePopover();
  // What counted as unread when the list was opened, so new entries keep their dot.
  const [seenBefore, setSeenBefore] = useState('');

  const mine = useMemo(() => notices.filter((n) => n.to === meId), [notices, meId]);
  const unread = mine.filter((n) => n.at > lastRead).length;

  const toggle = () => {
    if (!open) {
      setSeenBefore(lastRead);
      markRead(meId);
    }
    setOpen(!open);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        title="Notifications"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={toggle}
        className={iconButton}
      >
        <Bell aria-hidden size={18} strokeWidth={1.75} />
        {unread > 0 && (
          <span aria-hidden className="absolute right-1 top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-clay px-1 font-mono text-[10px] leading-4 text-card">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-24px)] animate-fade-in rounded-card border border-line bg-card p-1.5 shadow-sheet">
          <div className="flex items-center justify-between gap-2 pl-2.5">
            <p className="py-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Notifications</p>
            {/* On narrow screens the speaker lives here, so the top bar fits at 360px. */}
            <SoundToggle className="md:hidden" />
          </div>
          {mine.length === 0 ? (
            <p className="px-2.5 pb-3 text-sm text-ink-soft">Nothing yet. Requests, approvals and returns for you will show up here.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {mine.slice(0, 15).map((n) => {
                const { icon: Icon, ink } = KIND[n.kind];
                const fresh = n.at > seenBefore;
                const body = (
                  <>
                    <Icon aria-hidden size={15} strokeWidth={2} className={`mt-0.5 shrink-0 ${ink}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-ink">{n.text}</span>
                      <span className="block font-mono text-xs text-ink-faint">{when(n.at)}</span>
                    </span>
                    {fresh && <span aria-label="new" className="mt-1.5 size-2 shrink-0 rounded-full bg-clay" />}
                  </>
                );
                const cls = 'flex min-h-11 items-start gap-2.5 rounded px-2.5 py-2 hover:bg-sand';
                return (
                  <li key={n.id}>
                    {n.kind === 'request' ? (
                      <Link to="/inbox" className={cls} onClick={() => setOpen(false)}>
                        {body}
                      </Link>
                    ) : n.itemId ? (
                      <Link to={`/item/${n.itemId}`} className={cls} onClick={() => setOpen(false)}>
                        {body}
                      </Link>
                    ) : (
                      <div className={cls}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
