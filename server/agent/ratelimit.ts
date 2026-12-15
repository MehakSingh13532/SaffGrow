// Per-instance memory limit. It slows casual abuse of a public demo key; it is not
// a distributed limiter.
const hits = new Map<string, number[]>();

export function rateLimited(ip: string, bucket: string, max: number, windowMs = 60_000): boolean {
  const id = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return true;
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(id, recent);
  return false;
}
