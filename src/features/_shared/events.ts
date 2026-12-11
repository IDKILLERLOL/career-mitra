import type { WorldActivityEntry, WorldEvent, WorldNotification } from './types';
import { localPersistence, STORAGE_KEYS } from './storage';

const BASE_XP = 0;

interface ShellBridge {
  getUserSignals?: () => Promise<Partial<import('./types').UserSignals>>;
  onWorldEvent?: (event: WorldEvent) => void;
  t?: (key: string) => string | undefined;
}

function getCmBridge(): ShellBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { __cm?: ShellBridge }).__cm;
}

export const localXpLedger = {
  async getTotal(): Promise<number> {
    const val = await localPersistence.get<number>(STORAGE_KEYS.userXp);
    return val ?? BASE_XP;
  },
  async add(amount: number): Promise<number> {
    const current = await this.getTotal();
    const next = current + amount;
    await localPersistence.set(STORAGE_KEYS.userXp, next);
    return next;
  },
};

export const localActivityLog = {
  async list(): Promise<WorldActivityEntry[]> {
    return (await localPersistence.get<WorldActivityEntry[]>(STORAGE_KEYS.userActivity)) ?? [];
  },
  async push(entry: WorldActivityEntry): Promise<void> {
    const existing = await this.list();
    const next = [entry, ...existing].slice(0, 25);
    await localPersistence.set(STORAGE_KEYS.userActivity, next);
  },
};

export const localNotificationStore = {
  async list(): Promise<WorldNotification[]> {
    return (await localPersistence.get<WorldNotification[]>(STORAGE_KEYS.userNotifications)) ?? [];
  },
  async push(notif: WorldNotification): Promise<void> {
    const existing = await this.list();
    if (existing.some((n) => n.id === notif.id)) return;
    const next = [notif, ...existing].slice(0, 20);
    await localPersistence.set(STORAGE_KEYS.userNotifications, next);
  },
  async markAllRead(): Promise<void> {
    const existing = await this.list();
    await localPersistence.set(
      STORAGE_KEYS.userNotifications,
      existing.map((n) => ({ ...n, read: true })),
    );
  },
};

export function emitWorldEvent(event: WorldEvent): void {
  if (event.type === 'xp') {
    void localXpLedger.add(event.amount);
  }
  if (event.type === 'activity') {
    void localActivityLog.push(event.entry);
  }
  if (event.type === 'notification') {
    void localNotificationStore.push(event.payload);
  }

  const bridge = getCmBridge();
  bridge?.onWorldEvent?.(event);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<WorldEvent>('cm:world', { detail: event }));
  }
}

export function subscribeWorldEvents(handler: (event: WorldEvent) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (e: Event) => {
    const custom = e as CustomEvent<WorldEvent>;
    if (custom.detail) handler(custom.detail);
  };
  window.addEventListener('cm:world', listener);
  return () => window.removeEventListener('cm:world', listener);
}
