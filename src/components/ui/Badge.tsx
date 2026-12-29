type BadgeTone = 'accent' | 'blue' | 'amber' | 'pink' | 'green' | 'neutral';

const tones: Record<BadgeTone, string> = {
  accent: 'bg-accent/15 text-accent border-accent/25',
  blue: 'bg-sky-400/15 text-sky-300 border-sky-400/25',
  amber: 'bg-amber-400/15 text-amber-300 border-amber-400/25',
  pink: 'bg-pink-400/15 text-pink-300 border-pink-400/25',
  green: 'bg-emerald-400/15 text-emerald-300 border-emerald-400/25',
  neutral: 'bg-white/[0.06] text-ink-muted border-white/[0.1]',
};

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
