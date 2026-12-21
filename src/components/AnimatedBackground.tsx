import type { CSSProperties } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Calculator,
  FlaskConical,
  Headphones,
  Laptop,
  Pencil,
  Ruler,
  Trophy,
  Umbrella,
  type LucideIcon,
} from 'lucide-react';

/** Curved "lending trails" across a 1440×900 canvas (scaled to cover the viewport). */
const TRAILS: { d: string; dot: string; dur: number }[] = [
  { d: 'M -40 180 C 260 60, 520 320, 820 200 S 1300 80, 1500 260', dot: 'var(--clay)', dur: 10 },
  { d: 'M -40 520 C 220 420, 480 660, 760 540 S 1200 380, 1500 560', dot: 'var(--st-available)', dur: 12 },
  { d: 'M 120 940 C 300 760, 640 860, 900 720 S 1260 620, 1500 760', dot: 'var(--st-requested)', dur: 9 },
  { d: 'M 1180 -40 C 1060 200, 1300 420, 1120 620 S 980 860, 1080 960', dot: 'var(--clay)', dur: 11 },
];

/** Line-icon doodles: position (% of viewport), size, drift and timing. */
const DOODLES: { Icon: LucideIcon; x: number; y: number; size: number; dur: number; dx: number; dy: number; rot: number }[] = [
  { Icon: Calculator, x: 6, y: 12, size: 30, dur: 26, dx: 18, dy: 14, rot: 12 },
  { Icon: BookOpen, x: 28, y: 6, size: 32, dur: 31, dx: -14, dy: 20, rot: -10 },
  { Icon: Umbrella, x: 52, y: 16, size: 28, dur: 24, dx: 16, dy: -12, rot: 14 },
  { Icon: Laptop, x: 78, y: 9, size: 34, dur: 33, dx: -20, dy: 16, rot: -8 },
  { Icon: FlaskConical, x: 92, y: 30, size: 28, dur: 27, dx: -12, dy: -18, rot: 16 },
  { Icon: BatteryCharging, x: 14, y: 38, size: 26, dur: 29, dx: 20, dy: 10, rot: -14 },
  { Icon: Ruler, x: 40, y: 44, size: 32, dur: 35, dx: -16, dy: -14, rot: 18 },
  { Icon: Headphones, x: 66, y: 40, size: 30, dur: 23, dx: 14, dy: 18, rot: -12 },
  { Icon: Pencil, x: 85, y: 58, size: 28, dur: 30, dx: -18, dy: 12, rot: 20 },
  { Icon: Trophy, x: 4, y: 66, size: 30, dur: 25, dx: 16, dy: -16, rot: -10 },
  { Icon: Calculator, x: 26, y: 78, size: 26, dur: 32, dx: -12, dy: -20, rot: 12 },
  { Icon: BookOpen, x: 50, y: 70, size: 30, dur: 22, dx: 18, dy: 12, rot: -16 },
  { Icon: Umbrella, x: 72, y: 84, size: 32, dur: 34, dx: -14, dy: -12, rot: 10 },
  { Icon: Headphones, x: 94, y: 90, size: 26, dur: 28, dx: -16, dy: -18, rot: -18 },
];

/**
 * Decorative campus backdrop behind every page: dashed lending trails with travelling dots,
 * plus slowly drifting item doodles. Pure SVG/CSS, no JS loops; still for reduced motion.
 */
export function AnimatedBackground() {
  // Read once on render: SMIL motion isn't covered by the CSS reduced-motion rule.
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <svg className="absolute inset-0 size-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        {TRAILS.map((t, i) => (
          <g key={i}>
            <path id={`bb-trail-${i}`} d={t.d} fill="none" className="bg-trail" />
            <circle r="4" fill={t.dot} opacity="0.45">
              {still ? (
                <animateMotion dur="1s" fill="freeze" keyPoints={`${0.3 + i * 0.12};${0.3 + i * 0.12}`} keyTimes="0;1" calcMode="linear">
                  <mpath href={`#bb-trail-${i}`} />
                </animateMotion>
              ) : (
                <animateMotion dur={`${t.dur}s`} repeatCount="indefinite" begin={`-${i * 2}s`}>
                  <mpath href={`#bb-trail-${i}`} />
                </animateMotion>
              )}
            </circle>
          </g>
        ))}
      </svg>
      {DOODLES.map(({ Icon, x, y, size, dur, dx, dy, rot }, i) => (
        <span
          key={i}
          className="bg-doodle absolute text-ink"
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              '--dur': `${dur}s`,
              '--dx': `${dx}px`,
              '--dy': `${dy}px`,
              '--rot': `${rot}deg`,
            } as CSSProperties
          }
        >
          <Icon size={size} strokeWidth={1.5} />
        </span>
      ))}
    </div>
  );
}
