import { emitWorldEvent } from '../../_shared/events';
import { localPersistence, STORAGE_KEYS } from '../../_shared/storage';
import type {
  CollaborationPost,
  ConnectionEdge,
  LinkedInConnection,
  Person,
  PrivacySettings,
} from '../../_shared/types';

// People hidden because of a block in either direction. The auth layer fills
// this in; every reader below filters through it so blocked connections stay
// out of the board, smart networking, graph, and opportunity match lists.
let hiddenPersonIds = new Set<string>();

export function setHiddenPersonIds(ids: string[]): void {
  hiddenPersonIds = new Set(ids);
}

function withoutHidden<T extends { id: string }>(items: T[]): T[] {
  return hiddenPersonIds.size ? items.filter((item) => !hiddenPersonIds.has(item.id)) : items;
}

async function readAllPeople(): Promise<Person[]> {
  return (await localPersistence.get<Person[]>(STORAGE_KEYS.netDiscoveredPeople)) ?? [];
}

export async function getDiscoveredPeople(): Promise<Person[]> {
  return withoutHidden(await readAllPeople());
}

export async function mergeDiscoveredPeople(incoming: Person[]): Promise<Person[]> {
  const existing = await readAllPeople();
  const byId = new Map<string, Person>();
  for (const p of existing) byId.set(p.id, p);
  for (const p of incoming) byId.set(p.id, p);
  const merged = Array.from(byId.values());
  await localPersistence.set(STORAGE_KEYS.netDiscoveredPeople, merged);
  return withoutHidden(merged);
}

export async function getConnectedIds(): Promise<string[]> {
  const ids = (await localPersistence.get<string[]>(STORAGE_KEYS.netConnections)) ?? [];
  return ids.filter((id) => !hiddenPersonIds.has(id));
}

export async function getConnectionEdges(): Promise<ConnectionEdge[]> {
  const edges = (await localPersistence.get<ConnectionEdge[]>(STORAGE_KEYS.netEdges)) ?? [];
  return edges.filter(
    (edge) => !hiddenPersonIds.has(edge.from) && !hiddenPersonIds.has(edge.to),
  );
}

export async function connectWithPerson(person: Person): Promise<{
  connectedIds: string[];
  edges: ConnectionEdge[];
}> {
  // Ensure person is in discoveredPeople so the 3D graph & smart engines can resolve them
  await mergeDiscoveredPeople([person]);

  const ids = await getConnectedIds();
  const edges = await getConnectionEdges();
  const exists = ids.includes(person.id);

  if (exists) {
    const nextIds = ids.filter((id) => id !== person.id);
    const nextEdges = edges.filter(
      (e) => !((e.from === 'me' && e.to === person.id) || (e.to === 'me' && e.from === person.id)),
    );
    await localPersistence.set(STORAGE_KEYS.netConnections, nextIds);
    await localPersistence.set(STORAGE_KEYS.netEdges, nextEdges);
    return { connectedIds: nextIds, edges: nextEdges };
  }

  const nextIds = [person.id, ...ids];
  const newEdge: ConnectionEdge = {
    from: 'me',
    to: person.id,
    strength: Math.max(0.5, person.strength || 0.6),
    lastInteractionAt: new Date().toISOString().slice(0, 10),
  };
  const nextEdges = [newEdge, ...edges];
  await localPersistence.set(STORAGE_KEYS.netConnections, nextIds);
  await localPersistence.set(STORAGE_KEYS.netEdges, nextEdges);

  emitWorldEvent({ type: 'xp', amount: 15, reason: 'connect' });
  emitWorldEvent({
    type: 'activity',
    entry: {
      id: `act-conn-${person.id}-${Date.now()}`,
      feature: 'network',
      text: `Connected with ${person.name}`,
      at: new Date().toISOString(),
      href: '/network/map',
    },
  });

  return { connectedIds: nextIds, edges: nextEdges };
}

export async function getPinnedPersonIds(): Promise<string[]> {
  return (await localPersistence.get<string[]>(STORAGE_KEYS.netPins)) ?? [];
}

export async function togglePinPerson(personId: string): Promise<string[]> {
  const pins = await getPinnedPersonIds();
  const next = pins.includes(personId) ? pins.filter((id) => id !== personId) : [personId, ...pins];
  await localPersistence.set(STORAGE_KEYS.netPins, next);
  return next;
}

export async function getBoardPosts(): Promise<CollaborationPost[]> {
  return (await localPersistence.get<CollaborationPost[]>(STORAGE_KEYS.netBoardPosts)) ?? [];
}

export async function publishBoardPost(
  post: Omit<CollaborationPost, 'id' | 'postedAt'>,
): Promise<CollaborationPost[]> {
  const existing = await getBoardPosts();
  const created: CollaborationPost = {
    ...post,
    id: `post-${Date.now()}`,
    postedAt: new Date().toISOString().slice(0, 10),
  };
  const next = [created, ...existing];
  await localPersistence.set(STORAGE_KEYS.netBoardPosts, next);

  emitWorldEvent({ type: 'xp', amount: 25, reason: 'post-availability' });
  emitWorldEvent({
    type: 'activity',
    entry: {
      id: `act-board-${created.id}`,
      feature: 'network',
      text: `Published availability: "${created.building.slice(0, 50)}"`,
      at: new Date().toISOString(),
      href: '/network/board',
    },
  });
  return next;
}

export async function getPrivacySettings(): Promise<PrivacySettings> {
  return (
    (await localPersistence.get<PrivacySettings>(STORAGE_KEYS.netPrivacy)) ?? {
      scopes: { activity: true, posts: true, skills: true },
      communityDiscoverable: false,
    }
  );
}

export async function savePrivacySettings(settings: PrivacySettings): Promise<void> {
  await localPersistence.set(STORAGE_KEYS.netPrivacy, settings);
}

export async function getOAuthConnection(): Promise<LinkedInConnection | null> {
  return localPersistence.get<LinkedInConnection>(STORAGE_KEYS.netLinkedIn);
}

export async function saveOAuthConnection(conn: LinkedInConnection | null): Promise<void> {
  if (!conn) {
    await localPersistence.remove(STORAGE_KEYS.netLinkedIn);
    return;
  }
  await localPersistence.set(STORAGE_KEYS.netLinkedIn, conn);
}

export interface SentMessage {
  id: string;
  toPersonId: string;
  toName: string;
  channel: 'in-app' | 'linkedin' | 'email';
  body: string;
  sentAt: string;
}

export async function recordSentMessage(
  msg: Omit<SentMessage, 'id' | 'sentAt'>,
): Promise<SentMessage[]> {
  const existing = (await localPersistence.get<SentMessage[]>(STORAGE_KEYS.netMessages)) ?? [];
  const next: SentMessage[] = [
    { ...msg, id: `msg-${Date.now()}`, sentAt: new Date().toISOString() },
    ...existing,
  ];
  await localPersistence.set(STORAGE_KEYS.netMessages, next);
  return next;
}
