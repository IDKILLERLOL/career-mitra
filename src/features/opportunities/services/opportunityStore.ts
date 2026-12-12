import { emitWorldEvent } from '../../_shared/events';
import { addSkillsToProfile } from '../../_shared/shellAdapter';
import { localPersistence, STORAGE_KEYS } from '../../_shared/storage';
import { apiAuthHeaders } from '../../../lib/apiAuth';
import type {
  ApplicationStatus,
  CourseOpportunity,
  CourseProgress,
  EventOpportunity,
  FinancialProduct,
  Opportunity,
  OpportunityCategory,
  SavedApplication,
} from '../../_shared/types';

export interface LiveDiscoveryError {
  code: string;
  message: string;
}

export type LiveDiscoveryResult<T> =
  | { ok: true; items: T[] }
  | { ok: false; error: LiveDiscoveryError };

export async function getDiscoveredOpportunities(): Promise<Opportunity[]> {
  return (await localPersistence.get<Opportunity[]>(STORAGE_KEYS.oppDiscovered)) ?? [];
}

export async function mergeDiscoveredOpportunities(incoming: Opportunity[]): Promise<Opportunity[]> {
  const existing = await getDiscoveredOpportunities();
  const byId = new Map<string, Opportunity>();
  for (const item of existing) byId.set(item.id, item);
  for (const item of incoming) byId.set(item.id, item);
  const merged = Array.from(byId.values());
  await localPersistence.set(STORAGE_KEYS.oppDiscovered, merged);
  return merged;
}

export async function discoverLiveOpportunities(params: {
  category: OpportunityCategory;
  query: string;
  stage: string;
  city?: string;
  skills?: string[];
}): Promise<LiveDiscoveryResult<Opportunity>> {
  try {
    const res = await fetch('/api/discover-opportunities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiAuthHeaders()) },
      body: JSON.stringify(params),
    });
    const raw = await res.text();
    let payload: {
      items?: Opportunity[];
      error?: string;
      message?: string;
    } = {};
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      return {
        ok: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Live search is temporarily unavailable. Please try again later.',
        },
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        error: {
          code: payload.error ?? 'API_ERROR',
          message: payload.message ?? `Request failed (${res.status})`,
        },
      };
    }
    const items = payload.items ?? [];
    if (items.length > 0) {
      await mergeDiscoveredOpportunities(items);
    }
    return { ok: true, items };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach discovery endpoint.',
      },
    };
  }
}

export async function discoverLiveFinancialProducts(params: {
  product: 'credit-card' | 'savings' | 'investment';
  query?: string;
}): Promise<LiveDiscoveryResult<FinancialProduct>> {
  try {
    const res = await fetch('/api/financial-products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiAuthHeaders()) },
      body: JSON.stringify(params),
    });
    const payload = (await res.json()) as {
      items?: FinancialProduct[];
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        error: {
          code: payload.error ?? 'API_ERROR',
          message: payload.message ?? `Request failed (${res.status})`,
        },
      };
    }
    const items = payload.items ?? [];
    if (items.length > 0) {
      await mergeDiscoveredOpportunities(items);
    }
    return { ok: true, items };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach financial products endpoint.',
      },
    };
  }
}

export async function getSavedIds(): Promise<string[]> {
  return (await localPersistence.get<string[]>(STORAGE_KEYS.oppSaved)) ?? [];
}

export async function toggleSaveOpportunity(opp: Opportunity): Promise<string[]> {
  const saved = await getSavedIds();
  const exists = saved.includes(opp.id);
  const next = exists ? saved.filter((id) => id !== opp.id) : [opp.id, ...saved];
  await localPersistence.set(STORAGE_KEYS.oppSaved, next);

  if (!exists) {
    await upsertApplication(opp.id, 'saved');
    emitWorldEvent({ type: 'xp', amount: 5, reason: 'save' });
    emitWorldEvent({
      type: 'activity',
      entry: {
        id: `act-save-${opp.id}-${Date.now()}`,
        feature: 'opportunities',
        text: `Saved ${opp.title}`,
        at: new Date().toISOString(),
        href: `/opportunities/${opp.id}`,
      },
    });
  }
  return next;
}

export async function getPinnedIds(): Promise<string[]> {
  return (await localPersistence.get<string[]>(STORAGE_KEYS.oppPins)) ?? [];
}

export async function togglePinOpportunity(oppId: string): Promise<string[]> {
  const pins = await getPinnedIds();
  const next = pins.includes(oppId) ? pins.filter((id) => id !== oppId) : [oppId, ...pins];
  await localPersistence.set(STORAGE_KEYS.oppPins, next);
  return next;
}

export async function getApplications(): Promise<Record<string, SavedApplication>> {
  return (await localPersistence.get<Record<string, SavedApplication>>(STORAGE_KEYS.oppApplications)) ?? {};
}

export async function upsertApplication(
  opportunityId: string,
  status: ApplicationStatus,
  extra?: Partial<SavedApplication>,
): Promise<Record<string, SavedApplication>> {
  const apps = await getApplications();
  const prev = apps[opportunityId];
  apps[opportunityId] = {
    opportunityId,
    status,
    updatedAt: new Date().toISOString(),
    appliedAt: status === 'applied' ? new Date().toISOString() : prev?.appliedAt,
    ...extra,
  };
  await localPersistence.set(STORAGE_KEYS.oppApplications, apps);
  return apps;
}

export async function submitApplication(
  opp: Opportunity,
  documentIds: string[],
  note?: string,
): Promise<void> {
  await upsertApplication(opp.id, 'applied', { documentIds, note });
  const saved = await getSavedIds();
  if (!saved.includes(opp.id)) {
    await localPersistence.set(STORAGE_KEYS.oppSaved, [opp.id, ...saved]);
  }
  emitWorldEvent({ type: 'xp', amount: 40, reason: 'apply' });
  emitWorldEvent({ type: 'streak', kind: 'activity' });
  emitWorldEvent({
    type: 'activity',
    entry: {
      id: `act-apply-${opp.id}-${Date.now()}`,
      feature: 'opportunities',
      text: `Applied to ${opp.title}`,
      at: new Date().toISOString(),
      href: `/world/opportunities/${opp.id}`,
    },
  });
}

export async function getCourseProgressMap(): Promise<Record<string, CourseProgress>> {
  return (await localPersistence.get<Record<string, CourseProgress>>(STORAGE_KEYS.oppCourseProgress)) ?? {};
}

export async function updateCourseProgress(
  course: CourseOpportunity,
  percent: number,
): Promise<Record<string, CourseProgress>> {
  const map = await getCourseProgressMap();
  const prev = map[course.id];
  const clamped = Math.max(0, Math.min(100, percent));
  const completed = clamped >= 100;
  map[course.id] = {
    courseId: course.id,
    percent: clamped,
    completed,
    completedAt: completed ? prev?.completedAt ?? new Date().toISOString() : undefined,
  };
  await localPersistence.set(STORAGE_KEYS.oppCourseProgress, map);

  if (completed && !prev?.completed) {
    if (course.skillsTaught.length > 0) {
      await addSkillsToProfile(course.skillsTaught);
    }
    emitWorldEvent({ type: 'xp', amount: 60, reason: 'course-complete' });
    emitWorldEvent({ type: 'streak', kind: 'activity' });
    emitWorldEvent({
      type: 'activity',
      entry: {
        id: `act-course-${course.id}-${Date.now()}`,
        feature: 'opportunities',
        text: `Completed ${course.title} (+${course.skillsTaught.length} skills)`,
        at: new Date().toISOString(),
        href: `/opportunities/${course.id}`,
      },
    });
  }
  return map;
}

export async function getEventInterestIds(): Promise<string[]> {
  return (await localPersistence.get<string[]>(STORAGE_KEYS.oppEventInterest)) ?? [];
}

export async function toggleEventInterest(event: EventOpportunity): Promise<string[]> {
  const ids = await getEventInterestIds();
  const exists = ids.includes(event.id);
  const next = exists ? ids.filter((id) => id !== event.id) : [event.id, ...ids];
  await localPersistence.set(STORAGE_KEYS.oppEventInterest, next);
  if (!exists) {
    emitWorldEvent({ type: 'xp', amount: 10, reason: 'event-register' });
    emitWorldEvent({
      type: 'activity',
      entry: {
        id: `act-event-${event.id}-${Date.now()}`,
        feature: 'opportunities',
        text: `Registered interest in ${event.title}`,
        at: new Date().toISOString(),
        href: `/opportunities/${event.id}`,
      },
    });
  }
  return next;
}
