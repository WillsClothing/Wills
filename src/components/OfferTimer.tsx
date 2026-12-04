import { useEffect, useState } from 'react';

/** Time left until `end` (epoch ms), ticking every second. Null once it has passed. */
export function useTimeLeft(end: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (end == null) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [end]);
  if (end == null) return null;
  const ms = Math.max(0, end - now);
  const s = Math.floor(ms / 1000);
  return { ms, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

const two = (n: number) => String(n).padStart(2, '0');

/** Short text form for tight spots, e.g. "2d 14h 36m" or "36m 09s". */
export function timeLeftText(t: NonNullable<ReturnType<typeof useTimeLeft>>): string {
  if (t.days) return `${t.days}d ${t.hours}h ${t.minutes}m`;
  if (t.hours) return `${t.hours}h ${two(t.minutes)}m ${two(t.seconds)}s`;
  return `${t.minutes}m ${two(t.seconds)}s`;
}

/** The shopper-facing countdown to an offer's end. */
export default function OfferTimer({ end, compact = false }: { end: number | null; compact?: boolean }) {
  const t = useTimeLeft(end);
  if (!t || t.ms <= 0) return null;
  const units = [
    { v: t.days, l: t.days === 1 ? 'Day' : 'Days' },
    { v: t.hours, l: 'Hrs' },
    { v: t.minutes, l: 'Min' },
    { v: t.seconds, l: 'Sec' },
  ];
  const urgent = t.ms < 24 * 3600 * 1000;
  return (
    <div className={`offer-timer ${compact ? 'compact' : ''} ${urgent ? 'urgent' : ''}`} role="timer" aria-label={`Offer ends in ${timeLeftText(t)}`}>
      <p className="offer-timer-label">{urgent ? 'Last chance · ends in' : 'Offer ends in'}</p>
      <div className="offer-timer-tiles" aria-hidden="true">
        {units.map((u, i) => (
          <div className="offer-timer-unit" key={u.l}>
            {i > 0 && <span className="offer-timer-colon">:</span>}
            <div className="offer-timer-tile">
              <b key={u.v}>{two(u.v)}</b>
              <span>{u.l}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
