import type { Domain, LifeStage, Person } from '../../_shared/types';
import { normalizeTag } from '../../_shared/tags';

/**
 * Reads the community directory from Firestore and turns each public profile
 * into the same `Person` shape the Network feature already uses. This is what
 * makes real CareerMitra users show up next to GitHub/web discoveries without
 * any extra click.
 *
 * Reads `publicProfiles` first (safe fields only). Admins fall back to `users`
 * so the owner console has data before the backfill script has run; other
 * accounts simply get an empty list when the rules deny the read.
 */

const MAX_PEOPLE = 300;

let cache: Person[] | null = null;
let inflight: Promise<Person[]> | null = null;

const DOMAIN_HINTS: Array<{ domain: Domain; words: string[] }> = [
  {
    domain: 'tech',
    words: [
      'tech', 'software', 'developer', 'engineering', 'react', 'javascript', 'typescript',
      'python', 'java', 'web', 'frontend', 'backend', 'full stack', 'cloud', 'devops',
      'cyber', 'security', 'data science', 'machine learning', 'ai', 'android', 'ios',
    ],
  },
  {
    domain: 'finance',
    words: ['finance', 'investing', 'stock', 'trading', 'accounting', 'banking', 'economics', 'fintech', 'tax'],
  },
  {
    domain: 'design',
    words: ['design', 'ui', 'ux', 'graphic', 'illustration', 'figma', 'animation', 'branding'],
  },
  {
    domain: 'product',
    words: ['product', 'management', 'pm', 'analytics', 'growth', 'strategy'],
  },
  {
    domain: 'medical',
    words: ['medical', 'biology', 'neet', 'mbbs', 'nursing', 'pharmacy', 'health', 'doctor'],
  },
  {
    domain: 'business',
    words: ['business', 'marketing', 'sales', 'entrepreneur', 'startup', 'commerce', 'mba', 'operations'],
  },
];

const LIFE_STAGES: LifeStage[] = ['child', 'student', 'young-pro', 'adult'];

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asStringList(value: unknown, limit = 20): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const label = asString(item);
    const key = normalizeTag(label);
    if (!label || !key || seen.has(key)) continue;
    seen.add(key);
    out.push(label);
    if (out.length >= limit) break;
  }
  return out;
}

function inferDomain(tags: string[]): Domain {
  const haystack = tags.map(normalizeTag).join(' ');
  if (!haystack) return 'learning';
  for (const hint of DOMAIN_HINTS) {
    if (hint.words.some((word) => haystack.includes(word))) return hint.domain;
  }
  return 'learning';
}

function inferStage(value: unknown): LifeStage {
  return LIFE_STAGES.includes(value as LifeStage) ? (value as LifeStage) : 'student';
}

export function profileToPerson(uid: string, data: Record<string, unknown>): Person {
  const skills = asStringList(data.skills);
  const interests = asStringList(data.interests);
  const name = asString(data.displayName) || 'CareerMitra member';
  const subRole = asString(data.subRole);
  const bio = asString(data.bio);
  const city = asString(data.city);

  return {
    id: uid,
    name,
    headline: subRole || bio || 'CareerMitra community member',
    role: asString(data.accountType) || 'learner',
    city,
    lifeStage: inferStage(data.stage),
    domain: inferDomain([...skills, ...interests]),
    skills,
    topics: interests,
    openness: ['mentorship', 'collaboration', 'just-connecting'],
    platforms: [{ platform: 'career-mitra', tier: 'T1' }],
    signals: [],
    strength: 0.55,
    isCommunityUser: true,
  };
}

async function readCollection(collectionName: string): Promise<Person[]> {
  const [{ collection, getDocs, limit, query }, { db, auth }] = await Promise.all([
    import('firebase/firestore'),
    import('../../../lib/firebase'),
  ]);
  const snap = await getDocs(query(collection(db, collectionName), limit(MAX_PEOPLE)));
  const me = auth.currentUser?.uid;
  return snap.docs
    .map((doc) => profileToPerson(doc.id, doc.data() as Record<string, unknown>))
    .filter((person) => person.id !== me && person.name !== 'CareerMitra member');
}

async function fetchDirectory(): Promise<Person[]> {
  try {
    const publicProfiles = await readCollection('publicProfiles');
    if (publicProfiles.length) return publicProfiles;
  } catch {
    // Collection may not exist (or rules are not deployed) yet.
  }

  try {
    // Admin-only fallback so the owner sees real people immediately. Regular
    // members hit a permission error here and simply get an empty directory.
    return await readCollection('users');
  } catch {
    return [];
  }
}

export function getCachedDirectory(): Person[] {
  return cache ?? [];
}

export async function loadCommunityDirectory(force = false): Promise<Person[]> {
  if (cache && !force) return cache;
  if (inflight) return inflight;

  inflight = fetchDirectory()
    .then((people) => {
      cache = people;
      return people;
    })
    .catch(() => {
      cache = cache ?? [];
      return cache;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}
