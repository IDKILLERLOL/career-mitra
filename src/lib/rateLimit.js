const PREFIX = "careermitra:rate-limit:";

export function allowRateLimitedAction(name, limit = 5, windowMs = 60_000) {
  const now = Date.now();
  try {
    const key = `${PREFIX}${name}`;
    const values = JSON.parse(localStorage.getItem(key) || "[]").filter((time) => now - time < windowMs);
    if (values.length >= limit) return false;
    values.push(now);
    localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Continue if storage is unavailable; server-side rules remain authoritative.
  }
  return true;
}
