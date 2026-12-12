import type { UserSignals } from './types';

/**
 * Normalises a tag so "Web  Development", "web-development" and " Web
 * Development " are treated as the same interest/skill.
 */
export function normalizeTag(value: string): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/[.#]+/g, ' ')
    .replace(/\s+/g, ' ');
}

/** De-duplicates a list of tags while preserving the original casing/order. */
export function uniqueTags(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const label = value.trim();
    if (!label) continue;
    const key = normalizeTag(label);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

/** Every interest/skill/goal tag we know about the signed-in user. */
export function collectUserTags(signals: UserSignals): string[] {
  return uniqueTags([
    ...(signals.skills ?? []),
    ...(signals.learningTopics ?? []),
    ...((signals as UserSignals & { interests?: string[] }).interests ?? []),
    ...(signals.goals ?? []).flatMap((goal) => goal.tags ?? []),
  ]);
}

/**
 * Returns the tags two lists have in common. Exact matches count first, then
 * "safe" partial matches (>= 3 characters) so "react" matches "reactjs" but
 * "ai" does not match "trainer".
 */
export function sharedTags(left: string[], right: string[]): string[] {
  const rightTags = uniqueTags(right);
  const rightKeys = rightTags.map(normalizeTag);
  const matches: string[] = [];

  for (const tag of uniqueTags(left)) {
    const key = normalizeTag(tag);
    if (!key) continue;
    let matched = false;
    for (const candidate of rightKeys) {
      if (!candidate) continue;
      if (key === candidate) {
        matched = true;
        break;
      }
      if (key.length >= 3 && candidate.length >= 3 && (key.includes(candidate) || candidate.includes(key))) {
        matched = true;
        break;
      }
    }
    if (matched) matches.push(tag);
  }

  return matches;
}

/** Shared tags plus a short human-readable summary for UI reasons. */
export function describeSharedTags(common: string[]): string | null {
  if (!common.length) return null;
  const preview = common.slice(0, 3).join(', ');
  return `${common.length} tag${common.length === 1 ? '' : 's'} in common: ${preview}`;
}
