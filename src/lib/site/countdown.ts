export type CountdownUrgency = "normal" | "soon" | "ended";

/** Remaining milliseconds until a hold deadline, clamped at zero. Invalid input is treated as ended. */
export function remainingMs(expiresAtMs: string, nowMs: number): number {
  const deadline = Number(expiresAtMs);
  if (!Number.isFinite(deadline) || !Number.isFinite(nowMs)) return 0;
  return Math.max(0, deadline - nowMs);
}

/** Format a remaining duration. Hours are shown only when needed: 01:02:05 or 03:42. */
export function formatCountdownMs(ms: number): string {
  const totalSeconds = ms > 0 && Number.isFinite(ms) ? Math.ceil(ms / 1000) : 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

export function formatCountdown(expiresAtMs: string, nowMs: number): string {
  return formatCountdownMs(remainingMs(expiresAtMs, nowMs));
}

export function countdownUrgency(expiresAtMs: string, nowMs: number): CountdownUrgency {
  const left = remainingMs(expiresAtMs, nowMs);
  if (left <= 0) return "ended";
  return left <= 60_000 ? "soon" : "normal";
}
