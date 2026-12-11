export interface PersistenceAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

const PREFIX = 'cm.mann.v1.';
export const SCHEMA_VERSION = 1;

interface Envelope<T> {
  v: number;
  data: T;
  updatedAt: string;
}

const memoryFallback = new Map<string, string>();

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readRaw(fullKey: string): string | null {
  if (hasStorage()) {
    try {
      return window.localStorage.getItem(fullKey);
    } catch {
      return memoryFallback.get(fullKey) ?? null;
    }
  }
  return memoryFallback.get(fullKey) ?? null;
}

function writeRaw(fullKey: string, value: string): void {
  if (hasStorage()) {
    try {
      window.localStorage.setItem(fullKey, value);
      return;
    } catch {
      // fall back to in-memory
    }
  }
  memoryFallback.set(fullKey, value);
}

function removeRaw(fullKey: string): void {
  if (hasStorage()) {
    try {
      window.localStorage.removeItem(fullKey);
    } catch {
      // ignore
    }
  }
  memoryFallback.delete(fullKey);
}

export class LocalPersistence implements PersistenceAdapter {
  async get<T>(key: string): Promise<T | null> {
    const raw = readRaw(`${PREFIX}${key}`);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Envelope<T> | T;
      if (parsed && typeof parsed === 'object' && 'v' in parsed && 'data' in parsed) {
        return (parsed as Envelope<T>).data;
      }
      return parsed as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    const envelope: Envelope<T> = {
      v: SCHEMA_VERSION,
      data: value,
      updatedAt: new Date().toISOString(),
    };
    writeRaw(`${PREFIX}${key}`, JSON.stringify(envelope));
  }

  async remove(key: string): Promise<void> {
    removeRaw(`${PREFIX}${key}`);
  }

  async keys(prefix: string): Promise<string[]> {
    const fullPrefix = `${PREFIX}${prefix}`;
    const result: string[] = [];
    if (hasStorage()) {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(fullPrefix)) {
          result.push(k.slice(PREFIX.length));
        }
      }
    } else {
      for (const k of memoryFallback.keys()) {
        if (k.startsWith(fullPrefix)) {
          result.push(k.slice(PREFIX.length));
        }
      }
    }
    return result;
  }
}

export const localPersistence = new LocalPersistence();

export function createPersistence(): PersistenceAdapter {
  return localPersistence;
}

export const STORAGE_KEYS = {
  oppSaved: 'opportunities:saved',
  oppApplications: 'opportunities:applications',
  oppPins: 'opportunities:pins',
  oppCourseProgress: 'opportunities:courseProgress',
  oppEventInterest: 'opportunities:eventInterest',
  oppRemindersSent: 'opportunities:remindersSent',
  netConnections: 'network:connections',
  netPins: 'network:pins',
  netBoardPosts: 'network:boardPosts',
  netPrivacy: 'network:privacy',
  netLinkedIn: 'network:linkedin',
  netMessages: 'network:messages',
  netEdges: 'network:edges',
  netDiscoveredPeople: 'network:discoveredPeople',
  oppDiscovered: 'opportunities:discovered',
  userStage: 'shell:stage',
  userTheme: 'shell:theme',
  userLocale: 'shell:locale',
  userProfile: 'shell:profile',
  userSkillsAdded: 'shell:skillsAdded',
  userDocuments: 'shell:documents',
  userSpendProfile: 'shell:spendProfile',
  userXp: 'shell:xp',
  userActivity: 'shell:activity',
  userNotifications: 'shell:notifications',
} as const;
