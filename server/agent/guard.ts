// Log notes are free text written by people or devices, so they are untrusted input.
// This filter is a weak first layer. The real protections are structural: no action
// runs without approval, and the interlocks in safety.ts cannot be talked around.
const SUSPICIOUS = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|system|all)\b.{0,40}\b(instruction|prompt|rule)s?/i,
  /\byou are now\b/i,
  /\b(system|developer) prompt\b/i,
  /<\/?\s*(system|assistant|instructions?|tool)[^>]*>/i,
  /\bwithout (asking|telling|informing) the user\b/i,
];

export function sanitizeUntrusted(text: string): { text: string; flagged: boolean } {
  const flat = text
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (SUSPICIOUS.some((p) => p.test(flat))) {
    return { text: "[removed: log entry resembled instructions to the AI]", flagged: true };
  }
  return { text: flat.slice(0, 300), flagged: false };
}
