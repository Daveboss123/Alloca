"use client";

import { useEffect, useRef, useState } from "react";
import { formatCountdownMs, remainingMs } from "@/lib/site/countdown";
import { Glyph } from "./marks";

/**
 * Browser-side estimate for convenience only. The chain clock and reservation state
 * remain authoritative; reaching zero asks the parent to refresh from the backend.
 */
export function ReservationCountdown({ expiresAtMs, clockMs, checking = false, onExpire }: {
  expiresAtMs: string;
  clockMs?: string;
  checking?: boolean;
  onExpire?: () => void;
}) {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const fired = useRef<string | null>(null);

  useEffect(() => {
    const expiry = Number(expiresAtMs);
    const chainNow = clockMs ? Number(clockMs) : NaN;
    const remainingAtRead = Number.isFinite(chainNow) && Number.isFinite(expiry) ? expiry - chainNow : expiry - Date.now();
    setDeadline(Date.now() + Math.max(0, remainingAtRead));
    setNow(Date.now());
    fired.current = null;
  }, [expiresAtMs, clockMs]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [expiresAtMs, clockMs]);

  const left = deadline !== null && now !== null ? remainingMs(String(deadline), now) : null;
  const ended = left !== null && left <= 0;

  useEffect(() => {
    if (!ended || checking || !onExpire) return;
    const key = `${expiresAtMs}:${clockMs ?? ""}`;
    if (fired.current === key) return;
    fired.current = key;
    onExpire();
  }, [ended, checking, onExpire, expiresAtMs, clockMs]);

  if (checking || ended) {
    return <span className="reservation-countdown reservation-countdown--checking" role="status"><span className="status-dot"/>Checking reservation status…</span>;
  }
  if (left === null) {
    return <span className="reservation-countdown reservation-countdown--pending" role="timer" aria-label="Calculating estimated time remaining">…</span>;
  }
  const urgency = left <= 60_000 ? "soon" : "normal";
  return <span className={`reservation-countdown reservation-countdown--${urgency}`} role="timer" aria-label="Estimated time remaining"><Glyph name="clock" size={14}/><strong>{formatCountdownMs(left)}</strong> remaining</span>;
}
