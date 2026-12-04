import { useSyncExternalStore } from 'react';
import { offerWindow } from '../lib/api';
import { useStore } from '../lib/store';
import type { Promotion } from '../lib/types';

// One shared clock for every countdown on the page, ticking on the second boundary. Many cards, the top bar and
// the rings then update together in a single render, instead of each running its own timer a little apart.
let now = Date.now();
const listeners = new Set<() => void>();
let timer = 0;

function tick() {
  now = Date.now();
  listeners.forEach((l) => l());
  timer = window.setTimeout(tick, 1000 - (now % 1000) + 5);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    now = Date.now();
    timer = window.setTimeout(tick, 1000 - (now % 1000) + 5);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.clearTimeout(timer);
  };
}

const getNow = () => now;
const noop = () => () => {};

/** Time left until `end` (epoch ms), ticking every second. Null once it has passed. */
export function useTimeLeft(end: number | null) {
  const current = useSyncExternalStore(end == null ? noop : subscribe, getNow);
  if (end == null) return null;
  const ms = Math.max(0, end - current);
  const s = Math.floor(ms / 1000);
  return { ms, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

const two = (n: number) => String(n).padStart(2, '0');

/** Live offers that include this product and have an end time, soonest ending first. */
export function useTimedOffersFor(productId?: string): Promotion[] {
  const { promotions } = useStore();
  return promotions
    .filter((p) => offerWindow(p).end != null && (!productId || p.product_ids.includes(productId)))
    .sort((a, b) => offerWindow(a).end! - offerWindow(b).end!);
}

/** Clock form, e.g. "2d 14:36:09" or "14:36:09". */
export function clockText(t: NonNullable<ReturnType<typeof useTimeLeft>>): string {
  const hms = `${two(t.hours)}:${two(t.minutes)}:${two(t.seconds)}`;
  return t.days ? `${t.days}d ${hms}` : hms;
}

/** Short text form for tight spots, e.g. "2d 14h 36m" or "36m 09s". */
export function timeLeftText(t: NonNullable<ReturnType<typeof useTimeLeft>>): string {
  if (t.days) return `${t.days}d ${t.hours}h ${t.minutes}m`;
  if (t.hours) return `${t.hours}h ${two(t.minutes)}m ${two(t.seconds)}s`;
  return `${t.minutes}m ${two(t.seconds)}s`;
}

const R = 27;
const C = 2 * Math.PI * R;

/** The shopper-facing countdown to an offer's end: four gold rings that empty as each unit runs down. */
export default function OfferTimer({ start, end, compact = false }: { start?: number | null; end: number | null; compact?: boolean }) {
  const t = useTimeLeft(end);
  if (!t || t.ms <= 0 || end == null) return null;
  // The days ring shows how much of the whole offer is left (or the week ahead when there is no start time).
  const total = start != null && end > start ? end - start : Math.max(7, t.days + 1) * 86400000;
  const units = [
    { v: t.days, f: Math.min(1, t.ms / total), l: t.days === 1 ? 'Day' : 'Days' },
    { v: t.hours, f: t.hours / 24, l: 'Hrs' },
    { v: t.minutes, f: t.minutes / 60, l: 'Min' },
    { v: t.seconds, f: t.seconds / 60, l: 'Sec' },
  ];
  const urgent = t.ms < 24 * 3600 * 1000;
  return (
    <div className={`offer-timer ${compact ? 'compact' : ''} ${urgent ? 'urgent' : ''}`} role="timer" aria-label={`Offer ends in ${timeLeftText(t)}`}>
      <p className="offer-timer-label">{urgent ? 'Last chance · ends in' : 'Offer ends in'}</p>
      <div className="offer-timer-rings" aria-hidden="true">
        {units.map((u) => (
          <div className="offer-ring" key={u.l}>
            <svg viewBox="0 0 60 60">
              <circle className="offer-ring-track" cx="30" cy="30" r={R} />
              <circle className="offer-ring-fill" cx="30" cy="30" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - u.f)} />
            </svg>
            <div className="offer-ring-num">
              <b>{two(u.v)}</b>
              <span>{u.l}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A small live "ends in" line, for cards, the offers tab and the top bar. */
export function TimeLeft({ end, clock = true }: { end: number | null; clock?: boolean }) {
  const t = useTimeLeft(end);
  if (!t || t.ms <= 0) return null;
  return <span className="time-left">{clock ? clockText(t) : timeLeftText(t)}</span>;
}
