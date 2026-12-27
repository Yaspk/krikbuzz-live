// Sliding window: at most `max` messages in any `windowMs` for each user.
export function createRateLimiter(max = 5, windowMs = 10_000) {
  const sent = new Map<number, number[]>(); // user id -> times of recent messages

  // Returns 0 if allowed, otherwise the seconds to wait.
  return (userId: number, now = Date.now()) => {
    const recent = (sent.get(userId) ?? []).filter((time) => now - time < windowMs);
    sent.set(userId, recent);
    if (recent.length >= max) return Math.ceil((recent[0] + windowMs - now) / 1000);
    recent.push(now);
    return 0;
  };
}
