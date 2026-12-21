import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

/** Line icon + one friendly sentence + an action. Every list uses one. */
export function EmptyState({ icon: Icon, title, children, action }: Props) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line px-6 py-12 text-center">
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-card bg-sand text-ink-soft">
        <Icon aria-hidden size={22} strokeWidth={1.5} />
      </span>
      <p className="font-serif text-lg text-ink">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
