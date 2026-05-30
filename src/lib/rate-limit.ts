const attempts = new Map<string, { count: number; blockedUntil: number }>();

const MAX_ATTEMPTS = 5;
const BLOCK_DURATION = 15 * 60 * 1000; // 15 minutes

export function checkRateLimit(key: string): { allowed: boolean; remainingAttempts: number; blockedFor?: number } {
  const now = Date.now();
  const entry = attempts.get(key);

  if (entry && entry.blockedUntil > now) {
    const blockedFor = Math.ceil((entry.blockedUntil - now) / 1000 / 60);
    return { allowed: false, remainingAttempts: 0, blockedFor };
  }

  if (entry && entry.blockedUntil <= now) {
    attempts.delete(key);
  }

  return { allowed: true, remainingAttempts: MAX_ATTEMPTS - (entry?.count ?? 0) };
}

export function recordFailedAttempt(key: string): void {
  const entry = attempts.get(key) ?? { count: 0, blockedUntil: 0 };
  entry.count++;

  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = Date.now() + BLOCK_DURATION;
  }

  attempts.set(key, entry);
}

export function clearAttempts(key: string): void {
  attempts.delete(key);
}
