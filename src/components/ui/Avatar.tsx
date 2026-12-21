import type { User } from '../../domain/types';

const SIZES = { sm: 'size-6 text-[10px]', md: 'size-8 text-xs', lg: 'size-11 text-sm' } as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

/** Initials on a muted, low-saturation tint generated from user.hue. */
export function Avatar({ user, size = 'md' }: { user: User | undefined; size?: keyof typeof SIZES }) {
  const hue = user?.hue ?? 30;
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${SIZES[size]}`}
      style={{ backgroundColor: `hsl(${hue} 28% 86%)`, color: `hsl(${hue} 30% 28%)` }}
    >
      {user ? initials(user.name) : '?'}
    </span>
  );
}
