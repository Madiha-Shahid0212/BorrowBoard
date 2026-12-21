import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ChartColumn, Inbox, LayoutGrid, Package, Search, type LucideIcon } from 'lucide-react';
import { useInboxCount } from '../store/selectors';
import { NotificationBell, SlipPanel, SoundToggle } from './Notifications';
import { SheetHost } from './SheetHost';
import { SettingsMenu } from './SettingsMenu';
import { ThemeToggle } from './ThemeToggle';
import { UserSwitcher } from './UserSwitcher';
import { Toaster } from './ui/Toaster';

const NAV: { to: string; label: string; icon: LucideIcon; badge?: boolean }[] = [
  { to: '/', label: 'Board', icon: LayoutGrid },
  { to: '/my-stuff', label: 'My Stuff', icon: Package },
  { to: '/inbox', label: 'Inbox', icon: Inbox, badge: true },
  { to: '/campus', label: 'Campus', icon: ChartColumn },
];

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-clay px-1.5 font-mono text-[11px] leading-5 text-card">
      {count}
      <span className="sr-only"> pending {count === 1 ? 'request' : 'requests'}</span>
    </span>
  );
}

/** Search lives in the URL (?q=) so it survives refresh; typing elsewhere jumps to the Board. */
function SearchBox({ id, className = '' }: { id: string; className?: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const onBoard = pathname === '/';
  const value = onBoard ? (params.get('q') ?? '') : '';

  const update = (q: string) => {
    if (onBoard) {
      const next = new URLSearchParams(params);
      if (q) next.set('q', q);
      else next.delete('q');
      setParams(next, { replace: true });
    } else {
      navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
    }
  };

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search items by name
      </label>
      <Search aria-hidden size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => update(e.target.value)}
        placeholder="Search items, e.g. calculator"
        autoComplete="off"
        className="min-h-11 w-full rounded border border-line bg-card pl-9 pr-3 text-base text-ink placeholder:text-ink-faint hover:border-ink-faint focus-visible:border-clay md:min-h-10 md:text-sm"
      />
    </div>
  );
}

function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto flex max-w-content items-center gap-3 px-4 py-2.5 md:gap-6 md:px-8">
        <Link to="/" className="shrink-0 font-serif text-[26px] italic leading-none text-ink">
          BorrowBoard
        </Link>
        <SearchBox id="search-desktop" className="hidden max-w-md flex-1 md:block" />
        <div className="ml-auto flex items-center gap-1 md:gap-2">
          <UserSwitcher />
          <SoundToggle className="hidden md:inline-flex" />
          <SettingsMenu />
          <ThemeToggle className="hidden md:inline-flex" />
          <NotificationBell />
        </div>
      </div>
      <div className="px-4 pb-2.5 md:hidden">
        <SearchBox id="search-mobile" />
      </div>
    </header>
  );
}

function SideNav({ inbox }: { inbox: number }) {
  return (
    <nav aria-label="Main" className="sticky top-[72px] hidden w-52 shrink-0 self-start py-8 md:block">
      <ul className="flex flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon, badge }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-10 items-center gap-3 rounded px-3 text-sm font-medium transition-colors duration-150 ${
                  isActive ? 'bg-card text-ink ring-1 ring-line' : 'text-ink-soft hover:bg-sand hover:text-ink'
                }`
              }
            >
              <Icon aria-hidden size={18} strokeWidth={1.75} />
              <span className="flex-1">{label}</span>
              {badge && <Badge count={inbox} />}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function BottomTabs({ inbox }: { inbox: number }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-4">
        {NAV.map(({ to, label, icon: Icon, badge }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                  isActive ? 'text-clay' : 'text-ink-soft'
                }`
              }
            >
              <span className="relative">
                <Icon aria-hidden size={20} strokeWidth={1.75} />
                {badge && inbox > 0 && (
                  <span className="absolute -right-3 -top-1.5">
                    <Badge count={inbox} />
                  </span>
                )}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AppShell() {
  const inbox = useInboxCount();
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded bg-card px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <TopBar />
      <div className="mx-auto flex max-w-content gap-8 px-4 md:px-8">
        <SideNav inbox={inbox} />
        <main id="main" className="min-w-0 flex-1 pb-28 pt-6 md:pb-16 md:pt-8">
          <div key={pathname} className="page-in">
            <Outlet />
          </div>
        </main>
      </div>
      <BottomTabs inbox={inbox} />
      <SheetHost />
      <Toaster />
      <SlipPanel />
    </div>
  );
}
