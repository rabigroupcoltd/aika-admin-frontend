import { useCallback, useEffect, useRef, useState } from 'react';
import type { UnassignedOrder } from '@/modules/dispatch/type';

const MUTE_KEY = 'aiko-admin-chime-muted';

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (context) return context;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

// Browsers keep audio suspended until the person interacts with the page once.
if (typeof window !== 'undefined') {
  const unlock = () => {
    void audio()?.resume().catch(() => undefined);
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

/**
 * Two soft rising notes (E5 → A5), built from sine waves so no audio file is
 * needed. Silently does nothing if the browser has not allowed audio yet.
 */
let lastChimeAt = 0;

export function playChime(): void {
  const ctx = audio();
  if (!ctx || ctx.state !== 'running') return;

  // One event can trigger both the needs-rider chime and an alert chime.
  if (Date.now() - lastChimeAt < 1500) return;
  lastChimeAt = Date.now();

  const now = ctx.currentTime;
  [
    { freq: 659.25, at: 0 },
    { freq: 880, at: 0.16 },
  ].forEach(({ freq, at }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now + at);
    gain.gain.linearRampToValueAtTime(0.18, now + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.55);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + at);
    osc.stop(now + at + 0.6);
  });
}

export function useChimeMuted(): [boolean, () => void] {
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggle = useCallback(() => {
    setMuted((current) => {
      const next = !current;
      try {
        localStorage.setItem(MUTE_KEY, next ? '1' : '0');
      } catch {
        // Not remembered in a private window; the toggle still works for now.
      }
      if (!next) {
        void audio()?.resume().then(playChime).catch(() => undefined);
      }
      return next;
    });
  }, []);

  return [muted, toggle];
}

/** True when an order should have a human look at it. */
export function needsAttention(order: UnassignedOrder, waitingSeconds: number, thresholdSeconds: number): boolean {
  return order.status === 'NO_DRIVER_FOUND' || Boolean(order.declinedBy) || waitingSeconds >= thresholdSeconds;
}

/**
 * Chime once for each order the first time it needs attention. Orders already
 * waiting when the page opens are taken as seen, so a reload does not chime.
 */
export function useNeedsRiderChime({
  orders,
  fetchedAt,
  thresholdSeconds,
  muted,
}: {
  orders: UnassignedOrder[] | undefined;
  fetchedAt: number;
  thresholdSeconds: number;
  muted: boolean;
}) {
  const chimed = useRef<Set<string> | null>(null);
  const [tick, setTick] = useState(0);

  // Waiting time grows between fetches, so re-check every few seconds.
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 5_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!orders) return;
    const elapsed = Math.max(0, Math.round((Date.now() - fetchedAt) / 1000));
    const due = orders.filter((o) => needsAttention(o, o.waitingSeconds + elapsed, thresholdSeconds));

    if (chimed.current === null) {
      chimed.current = new Set(due.map((o) => o.id));
      return;
    }

    const fresh = due.filter((o) => !chimed.current!.has(o.id));
    fresh.forEach((o) => chimed.current!.add(o.id));
    if (fresh.length && !muted) playChime();
  }, [orders, fetchedAt, thresholdSeconds, muted, tick]);
}
