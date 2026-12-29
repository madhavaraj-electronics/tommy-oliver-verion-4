import { ChevronDown } from 'lucide-react';

interface TimePicker12hProps {
  id?: string;
  value: string;
  onChange: (next24h: string) => void;
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const BASE_MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function parse24h(value: string): { hour12: number; minute: string; period: 'AM' | 'PM' } {
  const [rawH, rawM] = (value || '09:00').split(':').map(Number);
  const safeH = Number.isFinite(rawH) ? Math.min(23, Math.max(0, rawH)) : 9;
  const safeM = Number.isFinite(rawM) ? Math.min(59, Math.max(0, rawM)) : 0;
  const period: 'AM' | 'PM' = safeH >= 12 ? 'PM' : 'AM';
  const hour12 = safeH % 12 === 0 ? 12 : safeH % 12;
  return {
    hour12,
    minute: String(safeM).padStart(2, '0'),
    period,
  };
}

function to24h(hour12: number, minute: string, period: 'AM' | 'PM'): string {
  let hour24 = hour12 % 12;
  if (period === 'PM') hour24 += 12;
  return `${String(hour24).padStart(2, '0')}:${minute}`;
}

export function TimePicker12h({ id, value, onChange }: TimePicker12hProps) {
  const { hour12, minute, period } = parse24h(value);
  const minuteOptions = BASE_MINUTES.includes(minute)
    ? BASE_MINUTES
    : [...BASE_MINUTES, minute].sort();

  const selectClass =
    'appearance-none rounded-lg border border-transparent bg-transparent py-1.5 pl-1.5 pr-4 text-sm font-medium text-ink focus:bg-navy-surface focus:outline-none';

  return (
    <div className="flex min-h-[42px] w-full min-w-0 items-center justify-between gap-1.5 rounded-xl border border-white/[0.12] bg-navy-deep/90 px-2 py-1 focus-within:border-accent/50">
      <div className="flex shrink-0 items-center gap-0.5">
        <div className="relative">
          <select
            id={id}
            aria-label="Hour"
            value={hour12}
            onChange={(e) => onChange(to24h(Number(e.target.value), minute, period))}
            className={selectClass}
          >
            {HOURS.map((h) => (
              <option key={h} value={h} className="bg-navy-deep text-ink">
                {String(h).padStart(2, '0')}
              </option>
            ))}
          </select>
          <ChevronDown
            size={12}
            className="pointer-events-none absolute right-0.5 top-1/2 -translate-y-1/2 text-ink-faint"
          />
        </div>

        <span className="text-sm font-semibold text-ink-faint">:</span>

        <div className="relative">
          <select
            aria-label="Minute"
            value={minute}
            onChange={(e) => onChange(to24h(hour12, e.target.value, period))}
            className={selectClass}
          >
            {minuteOptions.map((m) => (
              <option key={m} value={m} className="bg-navy-deep text-ink">
                {m}
              </option>
            ))}
          </select>
          <ChevronDown
            size={12}
            className="pointer-events-none absolute right-0.5 top-1/2 -translate-y-1/2 text-ink-faint"
          />
        </div>
      </div>

      <div className="flex shrink-0 rounded-lg border border-white/[0.08] bg-white/[0.04] p-0.5">
        {(['AM', 'PM'] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(to24h(hour12, minute, p))}
            className={`rounded-md px-2 py-1 text-[11px] font-semibold leading-none transition-colors ${
              period === p
                ? 'bg-accent/20 text-accent'
                : 'text-ink-faint hover:text-ink-muted'
            }`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}
