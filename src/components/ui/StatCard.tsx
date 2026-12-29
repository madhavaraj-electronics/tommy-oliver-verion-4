import type { LucideIcon } from 'lucide-react';
import { TrendingUp } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
}

export function StatCard({ label, value, hint, icon: Icon }: StatCardProps) {
  return (
    <div className="glass rounded-2xl p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/30">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-ink-faint">{label}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
          <Icon size={16} strokeWidth={2} />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl font-semibold text-ink">{value}</p>
      {hint && (
        <p className="mt-1 flex items-center gap-1 text-xs text-ink-faint">
          <TrendingUp size={12} className="text-accent" />
          {hint}
        </p>
      )}
    </div>
  );
}
