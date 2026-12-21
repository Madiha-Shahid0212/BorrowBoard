import type { ReactNode } from 'react';

export function Section({ title, count, hint, children, id }: { title: string; count?: number; hint?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-3">
      <div>
        <h2 className="flex items-baseline gap-2 font-serif text-lg text-ink">
          {title}
          {count !== undefined && <span className="font-mono text-sm text-ink-soft">{count}</span>}
        </h2>
        {hint && <p className="text-sm text-ink-soft">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
