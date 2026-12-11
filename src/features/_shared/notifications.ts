import type { NotificationPrefs, Opportunity } from './types';
import { localPersistence, STORAGE_KEYS } from './storage';
import { emitWorldEvent } from './events';

const THRESHOLD_DAYS = [30, 14, 7, 3, 1];

export function daysUntil(isoDate: string, now = new Date()): number {
  const target = new Date(isoDate);
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function isWithinQuietHours(prefs: NotificationPrefs, now = new Date()): boolean {
  if (!prefs.quietHours) return false;
  const { from, to } = prefs.quietHours;
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (from <= to) return hhmm >= from && hhmm <= to;
  return hhmm >= from || hhmm <= to;
}

export async function evaluateDeadlineReminders(
  items: Opportunity[],
  savedIds: string[],
  prefs: NotificationPrefs,
  now = new Date(),
): Promise<string[]> {
  if (!prefs.opportunities || prefs.deadlines === 'off') return [];
  if (isWithinQuietHours(prefs, now)) return [];

  const maxWindow = prefs.deadlines === '3d' ? 3 : prefs.deadlines === '7d' ? 7 : 14;
  const sent = (await localPersistence.get<Record<string, boolean>>(STORAGE_KEYS.oppRemindersSent)) ?? {};
  const newlySent: string[] = [];

  for (const opp of items) {
    if (!opp.deadline || !savedIds.includes(opp.id)) continue;
    const days = daysUntil(opp.deadline, now);
    if (days < 0 || days > maxWindow) continue;
    const bucket = THRESHOLD_DAYS.find((t) => days <= t && t <= maxWindow) ?? maxWindow;
    const dedupeKey = `${opp.id}:${bucket}d`;
    if (sent[dedupeKey]) continue;

    sent[dedupeKey] = true;
    newlySent.push(dedupeKey);
    emitWorldEvent({
      type: 'notification',
      payload: {
        id: `rem-${dedupeKey}`,
        title: `${opp.title} closes in ${days} day${days === 1 ? '' : 's'}`,
        body: `Saved ${opp.category} · ${opp.org}`,
        kind: 'deadline',
        at: now.toISOString(),
        href: `/world/opportunities/${opp.id}`,
      },
    });
  }

  if (newlySent.length > 0) {
    await localPersistence.set(STORAGE_KEYS.oppRemindersSent, sent);
  }
  return newlySent;
}
