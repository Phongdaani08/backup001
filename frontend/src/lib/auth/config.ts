/**
 * Client-safe authentication configuration.
 * Only reads NEXT_PUBLIC_* variables so nothing sensitive is bundled.
 */

const DEFAULT_IDLE_MS = 60_000;

export function getSessionIdleMs(): number {
  const raw = process.env.NEXT_PUBLIC_SESSION_IDLE_MS;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_IDLE_MS;
}
