import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-card border border-line bg-[var(--card-veil)] ${className}`} {...rest} />;
}

/** Dashed "ticket stub" perforation with punched notches at both ends. */
export function Perforation() {
  return (
    <div aria-hidden className="relative mx-4 border-t-2 border-dashed border-line">
      <span className="absolute -left-[23px] -top-[9px] size-4 rounded-full border border-line bg-paper [clip-path:inset(0_0_0_50%)]" />
      <span className="absolute -right-[23px] -top-[9px] size-4 rounded-full border border-line bg-paper [clip-path:inset(0_50%_0_0)]" />
    </div>
  );
}
