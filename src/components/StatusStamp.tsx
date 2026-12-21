import { TONES, type Tone } from '../lib/format';

interface Props {
  tone: Tone;
  /** Text inside the stamp; defaults to the tone's label. */
  text?: string;
  size?: 'sm' | 'lg';
  /** Rotated "rubber stamp" look; off for compact rows. */
  tilted?: boolean;
}

/** Ink stamp: colour + icon + text, never colour alone. */
export function StatusStamp({ tone, text, size = 'sm', tilted = true }: Props) {
  const meta = TONES[tone];
  const Icon = meta.icon;
  const sizing = size === 'lg' ? 'px-3 py-1.5 text-sm gap-2' : 'px-2 py-0.5 text-xs gap-1.5';
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-[4px] border-[1.5px] font-mono font-medium uppercase tracking-wide ${meta.ink} ${meta.tint} ${sizing} ${tilted ? '-rotate-2' : ''}`}
    >
      <Icon aria-hidden size={size === 'lg' ? 16 : 13} strokeWidth={2.25} />
      <span>{text ?? meta.label}</span>
    </span>
  );
}
