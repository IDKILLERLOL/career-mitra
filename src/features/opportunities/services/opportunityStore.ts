import { addDoc, collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { auth, db } from '../../../lib/firebase';
import { emitWorldEvent } from '../../_shared/events';
import { addSkillsToProfile } from '../../_shared/shellAdapter';
import { localPersistence, STORAGE_KEYS } from '../../_shared/storage';
import { apiAuthHeaders } from '../../../lib/apiAuth';
import type {
  ApplicationStatus,
  CourseOpportunity,
  CourseProgress,
  Domain,
  EventOpportunity,
  FinancialProduct,
  Opportunity,
  OpportunityCategory,
  SavedApplication,
  SourceRef,
  SourceTier,
} from '../../_shared/types';

export interface LiveDiscoveryError {
  code: string;
  message: string;
}

export type LiveDiscoveryResult<T> =
  | { ok: true; items: T[] }
  | { ok: false; error: LiveDiscoveryError };

function getBlockedSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  const bridge = (window as unknown as { __cm?: { getBlockedIds?: () => string[] } }).__cm;
  return new Set(bridge?.getBlockedIds?.() ?? []);
}

function toStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(/[,;|\n]/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeCategory(rawCat: unknown, fallbackCollection: 'opportunities' | 'events' | 'courses'): OpportunityCategory {
  const s = String(rawCat ?? '').trim().toLowerCase();
  if (s.includes('scholar') || s.includes('fellowship') || s.includes('grant')) return 'scholarship';
  if (s.includes('job') || s.includes('intern') || s.includes('career') || s.includes('role')) return 'job';
  if (s.includes('course') || s.includes('certif') || s.includes('bootcamp')) return 'course';
  if (s.includes('financ') || s.includes('credit') || s.includes('saving') || s.includes('invest')) return 'financial';
  if (s.includes('event') || s.includes('hack') || s.includes('work') || s.includes('comp') || s.includes('webinar') || s.includes('fest')) {
    return 'event';
  }
  if (fallbackCollection === 'events') return 'event';
  if (fallbackCollection === 'courses') return 'course';
  return 'job';
}

function normalizeDomain(raw: unknown): Domain {
  const s = String(raw ?? '').trim().toLowerCase();
  const valid: Domain[] = ['tech', 'finance', 'design', 'product', 'medical', 'learning', 'business'];
  if ((valid as string[]).includes(s)) return s as Domain;
  if (s.includes('web') || s.includes('ai') || s.includes('data') || s.includes('cyber') || s.includes('cloud') || s.includes('software')) {
    return 'tech';
  }
  if (s.includes('fin') || s.includes('bank') || s.includes('tax')) return 'finance';
  if (s.includes('med') || s.includes('bio') || s.includes('health')) return 'medical';
  if (s.includes('design') || s.includes('ux') || s.includes('ui')) return 'design';
  if (s.includes('prod')) return 'product';
  if (s.includes('bus') || s.includes('entrep')) return 'business';
  return 'learning';
}

function normalizeSource(raw: Record<string, unknown>, org: string): SourceRef {
  const today = new Date().toISOString().slice(0, 10);
  const rawSource = raw.source;
  if (rawSource && typeof rawSource === 'object' && !Array.isArray(rawSource)) {
    const s = rawSource as Record<string, unknown>;
    const tier = (['T1', 'T2', 'T3', 'T4'].includes(String(s.tier)) ? String(s.tier) : 'T2') as SourceTier;
    const url = typeof s.url === 'string' ? s.url : typeof raw.url === 'string' ? raw.url : '';
    return {
      name: String(s.name || org || 'CareerMitra').trim(),
      tier,
      url,
      asOf: String(s.asOf || raw.asOf || raw.createdAt || today).slice(0, 10),
      note: typeof s.note === 'string' ? s.note : undefined,
    };
  }
  const url =
    (typeof raw.url === 'string' && raw.url) ||
    (typeof raw.link === 'string' && raw.link) ||
    (typeof raw.applyUrl === 'string' && raw.applyUrl) ||
    '';
  const name = typeof rawSource === 'string' && rawSource.trim() ? rawSource.trim() : org || 'CareerMitra';
  return {
    name,
    tier: url.includes('.gov') || url.includes('.edu') || url.includes('.ac.in') ? 'T1' : 'T2',
    url,
    asOf: String(raw.asOf || raw.createdAt || today).slice(0, 10),
  };
}

export function normalizeFirestoreOpportunity(
  id: string,
  raw: Record<string, unknown>,
  sourceCollection: 'opportunities' | 'events' | 'courses' = 'opportunities',
): Opportunity {
  const category = normalizeCategory(raw.category ?? raw.type ?? raw.kind, sourceCollection);
  const title = String(raw.title || raw.name || 'Untitled Opportunity').trim();
  const org = String(
    raw.org ||
      raw.organization ||
      raw.company ||
      raw.provider ||
      raw.issuer ||
      raw.organizerName ||
      raw.creatorName ||
      (typeof raw.source === 'string' ? raw.source : '') ||
      'CareerMitra Partner',
  ).trim();
  const summary = String(raw.summary || raw.description || raw.details || title).trim();
  const domain = normalizeDomain(raw.domain ?? raw.field ?? raw.category);
  const tags = Array.from(
    new Set([
      ...toStringArray(raw.tags),
      ...toStringArray(raw.skills),
      ...toStringArray(raw.requiredSkills),
      ...toStringArray(raw.skillsTaught),
    ]),
  );
  const city = typeof raw.city === 'string' ? raw.city : typeof raw.location === 'string' ? raw.location : undefined;
  const remote =
    typeof raw.remote === 'boolean'
      ? raw.remote
      : Boolean(
          String(city || raw.mode || '')
            .toLowerCase()
            .match(/online|remote|pan[- ]?india/),
        );
  const deadlineRaw = raw.deadline ?? raw.date ?? raw.dueDate;
  const deadline = typeof deadlineRaw === 'string' && deadlineRaw.trim() && deadlineRaw !== 'TBD' ? deadlineRaw.trim() : undefined;
  const eligibilityNotes = Array.from(
    new Set([
      ...toStringArray(raw.eligibilityNotes),
      ...toStringArray(raw.eligibility),
      ...toStringArray(raw.eligibilityCriteria),
    ]),
  );
  const eligibilitySummary =
    typeof raw.eligibility === 'string'
      ? raw.eligibility
      : eligibilityNotes.length > 0
        ? eligibilityNotes.join(' · ')
        : undefined;
  const stipend =
    typeof raw.stipend === 'string'
      ? raw.stipend
      : typeof raw.salary === 'string'
        ? raw.salary
        : undefined;
  const creatorId =
    typeof raw.creatorId === 'string'
      ? raw.creatorId
      : typeof raw.organizerId === 'string'
        ? raw.organizerId
        : undefined;
  const status = typeof raw.status === 'string' ? raw.status : undefined;
  const source = normalizeSource(raw, org);

  const base = {
    id,
    title,
    org,
    summary,
    domain,
    tags,
    source,
    deadline,
    city,
    remote,
    stages: Array.isArray(raw.stages) ? (raw.stages as Opportunity['stages']) : undefined,
    status,
    creatorId,
    eligibilitySummary,
    stipend,
  };

  if (category === 'scholarship') {
    return {
      ...base,
      category: 'scholarship',
      field: toStringArray(raw.field).length ? toStringArray(raw.field) : [String(raw.domain || 'General')],
      ageMin: typeof raw.ageMin === 'number' ? raw.ageMin : undefined,
      ageMax: typeof raw.ageMax === 'number' ? raw.ageMax : undefined,
      incomeMax: typeof raw.incomeMax === 'number' ? raw.incomeMax : undefined,
      educationLevel: String(raw.educationLevel || raw.level || 'Students & Graduates'),
      award: String(raw.award || raw.amount || raw.prize || stipend || 'Merit / Need Support'),
      eligibilityNotes: eligibilityNotes.length > 0 ? eligibilityNotes : ['Open to eligible learners; check official criteria.'],
    };
  }

  if (category === 'course') {
    return {
      ...base,
      category: 'course',
      provider: String(raw.provider || org),
      free: typeof raw.free === 'boolean' ? raw.free : true,
      auditFree: typeof raw.auditFree === 'boolean' ? raw.auditFree : true,
      hours: typeof raw.hours === 'number' ? raw.hours : undefined,
      skillsTaught: toStringArray(raw.skillsTaught).length ? toStringArray(raw.skillsTaught) : tags,
      syllabusTopics: toStringArray(raw.syllabusTopics),
    };
  }

  if (category === 'event') {
    const typeStr = String(raw.kind || raw.type || 'hackathon').toLowerCase();
    const kind: EventOpportunity['kind'] = typeStr.includes('work')
      ? 'workshop'
      : typeStr.includes('fest')
        ? 'fest'
        : typeStr.includes('webinar')
          ? 'webinar'
          : 'hackathon';
    const modeStr = String(raw.mode || city || 'online').toLowerCase();
    const mode: EventOpportunity['mode'] = modeStr.includes('hybrid')
      ? 'hybrid'
      : modeStr.includes('offline') || (!remote && Boolean(city))
        ? 'offline'
        : 'online';
    return {
      ...base,
      category: 'event',
      kind,
      mode,
      startsAt:
        (typeof raw.startsAt === 'string' && raw.startsAt) ||
        (deadline ? new Date(deadline).toISOString() : new Date().toISOString()),
      platform: source.url.includes('devfolio')
        ? 'devfolio'
        : source.url.includes('unstop')
          ? 'unstop'
          : source.url.includes('linkedin')
            ? 'linkedin'
            : 'college',
    };
  }

  if (category === 'financial') {
    return {
      ...base,
      category: 'financial',
      product: (['credit-card', 'savings', 'investment'].includes(String(raw.product))
        ? raw.product
        : 'savings') as FinancialProduct['product'],
      issuer: String(raw.issuer || org),
      facts:
        raw.facts && typeof raw.facts === 'object' && !Array.isArray(raw.facts)
          ? (raw.facts as Record<string, string | number>)
          : {},
      annualFee: typeof raw.annualFee === 'number' ? raw.annualFee : undefined,
      interestRate: typeof raw.interestRate === 'number' ? raw.interestRate : undefined,
      minBalance: typeof raw.minBalance === 'number' ? raw.minBalance : undefined,
    };
  }

  const expStr = String(raw.experience || raw.type || '').toLowerCase();
  const experience: JobOpportunityExperience = expStr.includes('intern')
    ? 'internship'
    : expStr.includes('1-3')
      ? '1-3y'
      : expStr.includes('3+')
        ? '3+y'
        : 'fresher';

  return {
    ...base,
    category: 'job',
    role: String(raw.role || title),
    experience,
    stipendMin: typeof raw.stipendMin === 'number' ? raw.stipendMin : undefined,
    stipendMax: typeof raw.stipendMax === 'number' ? raw.stipendMax : undefined,
    requiredSkills: toStringArray(raw.requiredSkills).length ? toStringArray(raw.requiredSkills) : tags,
    niceToHave: toStringArray(raw.niceToHave),
    board: source.url.includes('linkedin')
      ? 'linkedin'
      : source.url.includes('internshala')
        ? 'internshala'
        : source.url.includes('naukri')
          ? 'naukri'
          : 'company',
  };
}

type JobOpportunityExperience = 'internship' | 'fresher' | '1-3y' | '3+y';

export interface OpportunityLoadResult {
  items: Opportunity[];
  permissionError: boolean;
}

export async function loadAllOpportunities(): Promise<OpportunityLoadResult> {
  const currentUid = auth.currentUser?.uid || '';
  const blocked = getBlockedSet();
  const byId = new Map<string, Opportunity>();
  let permissionError = false;

  const cached = (await localPersistence.get<Opportunity[]>(STORAGE_KEYS.oppDiscovered)) ?? [];
  for (const item of cached) {
    if (item?.id) byId.set(item.id, item);
  }

  if (currentUid) {
    const results = await Promise.allSettled([
      getDocs(collection(db, 'opportunities')),
      getDocs(collection(db, 'events')),
      getDocs(collection(db, 'courses')),
    ]);

    const collections: Array<'opportunities' | 'events' | 'courses'> = ['opportunities', 'events', 'courses'];
    results.forEach((res, idx) => {
      const colName = collections[idx];
      if (res.status === 'rejected') {
        const code = String((res.reason as { code?: string })?.code ?? '');
        if (colName === 'opportunities' && (code === 'permission-denied' || code.includes('permission'))) {
          permissionError = true;
        }
        return;
      }

      for (const docSnap of res.value.docs) {
        const data = docSnap.data() as Record<string, unknown>;
        const ownerId = String(data.creatorId || data.organizerId || '');
        if (ownerId && blocked.has(ownerId)) continue;

        const status = typeof data.status === 'string' ? data.status : '';
        if (status === 'pending_verification' && ownerId && ownerId !== currentUid) {
          continue;
        }
        // Keep courses focused unless explicitly marked as opportunity/course listing
        if (colName === 'courses' && status && status !== 'verified' && ownerId !== currentUid) {
          continue;
        }

        const normalized = normalizeFirestoreOpportunity(docSnap.id, data, colName);
        byId.set(normalized.id, normalized);
      }
    });
  }

  const merged = Array.from(byId.values());
  if (merged.length > 0) {
    await localPersistence.set(STORAGE_KEYS.oppDiscovered, merged);
  }
  return { items: merged, permissionError };
}

export async function getDiscoveredOpportunities(): Promise<Opportunity[]> {
  const res = await loadAllOpportunities();
  return res.items;
}

export async function fetchOpportunityById(id: string): Promise<Opportunity | null> {
  const all = await getDiscoveredOpportunities();
  const found = all.find((o) => o.id === id);
  if (found) return found;

  if (!auth.currentUser) return null;
  for (const colName of ['opportunities', 'events', 'courses'] as const) {
    try {
      const snap = await getDoc(doc(db, colName, id));
      if (snap.exists()) {
        return normalizeFirestoreOpportunity(snap.id, snap.data() as Record<string, unknown>, colName);
      }
    } catch {
      // Ignore inaccessible collections
    }
  }
  return null;
}

export async function createOpportunityRecord(
  input: {
    title: string;
    type: string;
    org?: string;
    city: string;
    date: string;
    url: string;
    description: string;
    eligibility?: string;
    tags?: string[];
  },
  userInfo: { uid: string; displayName: string },
): Promise<Opportunity> {
  const now = new Date().toISOString();
  const category = normalizeCategory(input.type, 'opportunities');
  const payload = {
    title: input.title.trim(),
    type: input.type.trim() || 'Event',
    category,
    org: (input.org || userInfo.displayName || 'Community Member').trim(),
    city: input.city.trim() || 'Online',
    remote: /online|remote|pan/i.test(input.city || 'Online'),
    deadline: input.date.trim() || '',
    date: input.date.trim() || 'TBD',
    url: input.url.trim(),
    summary: input.description.trim() || input.title.trim(),
    description: input.description.trim(),
    eligibility: (input.eligibility || '').trim(),
    eligibilityNotes: (input.eligibility || '')
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean),
    tags: input.tags && input.tags.length > 0 ? input.tags : [input.type.trim() || category],
    creatorId: userInfo.uid,
    organizerId: userInfo.uid,
    organizerName: userInfo.displayName || 'Member',
    status: 'pending_verification',
    createdAt: now,
  };

  let createdId = `opp-${Date.now()}`;
  try {
    const ref = await addDoc(collection(db, 'opportunities'), payload);
    createdId = ref.id;
  } catch {
    // Fallback to events collection if opportunities rules are not yet deployed
    const ref = await addDoc(collection(db, 'events'), payload);
    createdId = ref.id;
  }

  const normalized = normalizeFirestoreOpportunity(createdId, payload, 'opportunities');
  await mergeDiscoveredOpportunities([normalized]);
  return normalized;
}

export async function mergeDiscoveredOpportunities(incoming: Opportunity[]): Promise<Opportunity[]> {
  const existing = (await localPersistence.get<Opportunity[]>(STORAGE_KEYS.oppDiscovered)) ?? [];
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
