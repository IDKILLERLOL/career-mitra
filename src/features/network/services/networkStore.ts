import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { localPersistence, STORAGE_KEYS } from '../../_shared/storage';
import type { PrivacySettings } from '../../_shared/types';
import type {
  FriendshipRecord,
  NetworkingSnapshot,
  PeerProfile,
  PublicGoalSummary,
} from '../types';
import { getSharedInterestSkillTags, makeFriendshipId } from './peerMatching';

let hiddenPersonIds = new Set<string>();

export function setHiddenPersonIds(ids: string[]): void {
  hiddenPersonIds = new Set(ids);
}

function getHiddenSet(): Set<string> {
  const combined = new Set(hiddenPersonIds);
  if (typeof window !== 'undefined') {
    const bridge = (window as unknown as { __cm?: { getBlockedIds?: () => string[] } }).__cm;
    const extra = bridge?.getBlockedIds?.() ?? [];
    for (const id of extra) combined.add(id);
  }
  return combined;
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

const MAX_AVATAR_URL_LEN = 150000;

function sanitizePhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) {
    return trimmed.length <= MAX_AVATAR_URL_LEN ? trimmed : '';
  }
  return trimmed.slice(0, 2048);
}

function normalizePeerProfile(uid: string, raw: Record<string, unknown>): PeerProfile {
  const discoverable = raw.communityDiscoverable === true;
  const resolvedUid = typeof raw.uid === 'string' && raw.uid ? raw.uid : uid;
  const rawGoals = Array.isArray(raw.publicGoals) ? raw.publicGoals : [];
  const publicGoals: PublicGoalSummary[] = discoverable
    ? rawGoals
        .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
        .map((g) => ({
          title: typeof g.title === 'string' ? g.title : '',
          category: typeof g.category === 'string' ? g.category : 'General',
          progress: typeof g.progress === 'number' ? g.progress : 0,
        }))
        .filter((g) => g.title.length > 0)
    : [];

  const dedupedFriendIds =
    discoverable && Array.isArray(raw.friendIds)
      ? Array.from(
          new Set(
            raw.friendIds.filter(
              (x): x is string => typeof x === 'string' && x.trim().length > 0 && x !== resolvedUid,
            ),
          ),
        )
      : [];

  return {
    uid: resolvedUid,
    displayName:
      typeof raw.displayName === 'string' && raw.displayName.trim()
        ? raw.displayName.trim()
        : 'CareerMitra Member',
    photoURL: typeof raw.photoURL === 'string' ? raw.photoURL : '',
    subRole: discoverable && typeof raw.subRole === 'string' ? raw.subRole : '',
    headline: discoverable && typeof raw.headline === 'string' ? raw.headline : '',
    education: discoverable && typeof raw.education === 'string' ? raw.education : '',
    experience: discoverable && typeof raw.experience === 'string' ? raw.experience : '',
    stage: discoverable && typeof raw.stage === 'string' ? raw.stage : '',
    city: discoverable && typeof raw.city === 'string' ? raw.city : '',
    state: discoverable && typeof raw.state === 'string' ? raw.state : '',
    country: discoverable && typeof raw.country === 'string' ? raw.country : '',
    bio: discoverable && typeof raw.bio === 'string' ? raw.bio : '',
    interests:
      discoverable && Array.isArray(raw.interests)
        ? Array.from(new Set(raw.interests.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)))
        : [],
    skills:
      discoverable && Array.isArray(raw.skills)
        ? Array.from(new Set(raw.skills.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)))
        : [],
    xp: discoverable && typeof raw.xp === 'number' && raw.xp >= 0 ? raw.xp : 0,
    streak: discoverable && typeof raw.streak === 'number' && raw.streak >= 0 ? raw.streak : 0,
    publicGoals,
    friendIds: dedupedFriendIds,
    communityDiscoverable: discoverable,
    isSample: raw.isSample === true,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

export async function syncPeerProfile(
  uid: string,
  profileData: Record<string, unknown> | null | undefined,
  options?: { friendIds?: string[]; publicGoals?: PublicGoalSummary[] },
): Promise<void> {
  if (!uid || !profileData) return;
  const discoverable = profileData.communityDiscoverable === true;

  try {
    let publicGoals: PublicGoalSummary[] = options?.publicGoals ?? [];
    let friendIds: string[] = options?.friendIds ?? [];

    if (discoverable) {
      if (!options?.publicGoals) {
        try {
          const goalsSnap = await getDocs(collection(db, 'users', uid, 'goals'));
          publicGoals = goalsSnap.docs
            .map((d) => d.data())
            .filter((g) => typeof g.title === 'string' && g.title.trim().length > 0)
            .slice(0, 20)
            .map((g) => ({
              title: String(g.title).slice(0, 120),
              category: String(g.category || 'General').slice(0, 40),
              progress: Math.max(0, Math.min(100, Number(g.progress) || 0)),
            }));
        } catch {
          publicGoals = [];
        }
      }

      if (!options?.friendIds) {
        try {
          const fSnap = await getDocs(
            query(collection(db, 'friendships'), where('users', 'array-contains', uid)),
          );
          friendIds = fSnap.docs
            .map((d) => d.data())
            .filter((f) => f.status === 'accepted' && Array.isArray(f.users))
            .map((f) => (f.users as string[]).find((id) => id !== uid))
            .filter((id): id is string => Boolean(id))
            .slice(0, 500);
        } catch {
          friendIds = [];
        }
      }
    } else {
      // Strictly strip public career details when privacy is enabled.
      publicGoals = [];
      friendIds = [];
    }

    const isAdminUser = profileData.isAdmin === true || profileData.accountType === 'admin';
    const payload = discoverable && !isAdminUser
      ? {
          uid,
          displayName: String(profileData.displayName || '').slice(0, 120),
          photoURL: sanitizePhotoUrl(profileData.photoURL),
          stage: String(profileData.stage || 'student').slice(0, 32),
          subRole: String(profileData.subRole || '').slice(0, 120),
          headline: String(profileData.headline || '').slice(0, 200),
          education: String(profileData.education || '').slice(0, 300),
          experience: String(profileData.experience || '').slice(0, 1000),
          country: String(profileData.country || '').slice(0, 120),
          state: String(profileData.state || '').slice(0, 120),
          city: String(profileData.city || '').slice(0, 120),
          bio: String(profileData.bio || '').slice(0, 1000),
          interests: Array.isArray(profileData.interests)
            ? profileData.interests.slice(0, 50)
            : [],
          skills: Array.isArray(profileData.skills) ? profileData.skills.slice(0, 50) : [],
          xp: Math.max(0, Math.floor(Number(profileData.xp) || 0)),
          streak: Math.max(0, Math.floor(Number(profileData.streak) || 0)),
          publicGoals,
          friendIds: Array.from(new Set(friendIds.filter((id) => id && id !== uid))),
          communityDiscoverable: true,
          ...(profileData.isSample === true ? { isSample: true } : {}),
          updatedAt: new Date().toISOString(),
        }
      : {
          uid,
          displayName: String(profileData.displayName || '').slice(0, 120),
          photoURL: sanitizePhotoUrl(profileData.photoURL),
          stage: '',
          subRole: '',
          headline: '',
          education: '',
          experience: '',
          country: '',
          state: '',
          city: '',
          bio: '',
          interests: [],
          skills: [],
          xp: 0,
          streak: 0,
          publicGoals: [],
          friendIds: [],
          communityDiscoverable: false,
          updatedAt: new Date().toISOString(),
        };

    await setDoc(doc(db, 'peerProfiles', uid), payload, { merge: true });
  } catch {
    // Non-blocking if peerProfiles rules are not deployed yet.
  }
}

export async function loadNetworkingSnapshot(
  currentUid: string,
  currentUserProfile?: Record<string, unknown> | null,
): Promise<NetworkingSnapshot> {
  const hidden = getHiddenSet();
  if (typeof window !== 'undefined') {
    const bridge = (window as unknown as { __cm?: { loadBlockedIds?: () => Promise<string[]> } }).__cm;
    if (bridge?.loadBlockedIds) {
      try {
        const latestBlocked = await bridge.loadBlockedIds();
        for (const id of latestBlocked) hidden.add(id);
      } catch {
        // Keep cached hidden IDs.
      }
    }
  }

  try {
    const [friendshipsSnap, discoverSnap, goalsSnap] = await Promise.all([
      getDocs(query(collection(db, 'friendships'), where('users', 'array-contains', currentUid))),
      getDocs(collection(db, 'peerProfiles')),
      getDocs(collection(db, 'users', currentUid, 'goals')).catch(() => null),
    ]);

    const myGoals: PublicGoalSummary[] = goalsSnap
      ? goalsSnap.docs
          .map((d) => d.data())
          .filter((g) => typeof g.title === 'string' && g.title.trim().length > 0)
          .map((g) => ({
            title: String(g.title),
            category: String(g.category || 'General'),
            progress: Math.max(0, Math.min(100, Number(g.progress) || 0)),
          }))
      : [];

    const friendships: FriendshipRecord[] = friendshipsSnap.docs
      .map((d) => {
        const data = d.data();
        const users = Array.isArray(data.users) ? (data.users as [string, string]) : null;
        if (!users || users.length !== 2) return null;
        return {
          id: d.id,
          users,
          requesterId: String(data.requesterId || ''),
          recipientId: String(data.recipientId || ''),
          status: data.status === 'accepted' ? 'accepted' : 'pending',
          createdAt: String(data.createdAt || ''),
          updatedAt: String(data.updatedAt || ''),
        } satisfies FriendshipRecord;
      })
      .filter((item): item is FriendshipRecord => {
        if (!item) return false;
        const otherId = item.users.find((id) => id !== currentUid);
        return Boolean(otherId && !hidden.has(otherId));
      });

    const peerMap = new Map<string, PeerProfile>();
    for (const d of discoverSnap.docs) {
      if (d.id === currentUid || hidden.has(d.id)) continue;
      const raw = d.data();
      if (raw.communityDiscoverable === false || raw.isAdmin === true) continue;
      peerMap.set(d.id, normalizePeerProfile(d.id, raw));
    }

    // Fetch profiles for existing friends / pending requests even if they later
    // switched their Profile privacy toggle to private.
    const neededUids = new Set<string>();
    for (const f of friendships) {
      const otherId = f.users.find((id) => id !== currentUid);
      if (otherId && !peerMap.has(otherId)) {
        neededUids.add(otherId);
      }
    }

    if (neededUids.size > 0) {
      await Promise.all(
        Array.from(neededUids).map(async (uid) => {
          try {
            const snap = await getDoc(doc(db, 'peerProfiles', uid));
            if (snap.exists()) {
              peerMap.set(uid, normalizePeerProfile(uid, snap.data()));
            } else {
              peerMap.set(uid, {
                uid,
                displayName: 'CareerMitra Member',
                interests: [],
                skills: [],
                xp: 0,
                streak: 0,
                publicGoals: [],
                friendIds: [],
                communityDiscoverable: false,
              });
            }
          } catch {
            peerMap.set(uid, {
              uid,
              displayName: 'CareerMitra Member',
              interests: [],
              skills: [],
              xp: 0,
              streak: 0,
              publicGoals: [],
              friendIds: [],
              communityDiscoverable: false,
            });
          }
        }),
      );
    }

    const friendIds = friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => f.users.find((id) => id !== currentUid))
      .filter((id): id is string => Boolean(id));

    const friends = friendIds
      .map((id) => peerMap.get(id))
      .filter((p): p is PeerProfile => Boolean(p))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));

    const incomingRequests = friendships
      .filter((f) => f.status === 'pending' && f.recipientId === currentUid)
      .map((friendship) => {
        const peerId = friendship.requesterId;
        const peer = peerMap.get(peerId);
        return peer ? { friendship, peer } : null;
      })
      .filter((x): x is { friendship: FriendshipRecord; peer: PeerProfile } => Boolean(x));

    const outgoingRequests = friendships
      .filter((f) => f.status === 'pending' && f.requesterId === currentUid)
      .map((friendship) => {
        const peerId = friendship.recipientId;
        const peer = peerMap.get(peerId);
        return peer ? { friendship, peer } : null;
      })
      .filter((x): x is { friendship: FriendshipRecord; peer: PeerProfile } => Boolean(x));

    const myTagProfile = currentUserProfile
      ? {
          interests: Array.isArray(currentUserProfile.interests)
            ? (currentUserProfile.interests as string[])
            : [],
          skills: Array.isArray(currentUserProfile.skills)
            ? (currentUserProfile.skills as string[])
            : [],
        }
      : null;

    const discoverPeers = Array.from(peerMap.values())
      .filter((p) => p.uid !== currentUid)
      .sort((a, b) => {
        // Most shared interests/skills first: that is the core relevance signal
        // for "people you should meet", then fall back to a stable name order.
        const overlap =
          getSharedInterestSkillTags(myTagProfile, b).length -
          getSharedInterestSkillTags(myTagProfile, a).length;
        return overlap || a.displayName.localeCompare(b.displayName);
      });

    const myProfile: PeerProfile | null = currentUserProfile
      ? normalizePeerProfile(currentUid, {
          ...currentUserProfile,
          uid: currentUid,
          publicGoals: myGoals,
          friendIds,
        })
      : null;

    // Keep own peerProfile friendIds & publicGoals fresh in the background.
    if (currentUserProfile) {
      void syncPeerProfile(currentUid, currentUserProfile, { friendIds, publicGoals: myGoals });
    }

    return {
      myProfile,
      friends,
      incomingRequests,
      outgoingRequests,
      discoverPeers,
      friendIds,
      friendships,
      myGoals,
      permissionError: false,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    return {
      myProfile: null,
      friends: [],
      incomingRequests: [],
      outgoingRequests: [],
      discoverPeers: [],
      friendIds: [],
      friendships: [],
      myGoals: [],
      permissionError: code === 'permission-denied' || code.includes('permission'),
    };
  }
}

export async function sendFriendRequest(
  currentUid: string,
  targetUid: string,
): Promise<FriendshipRecord> {
  const id = makeFriendshipId(currentUid, targetUid);
  const users: [string, string] =
    currentUid < targetUid ? [currentUid, targetUid] : [targetUid, currentUid];
  const now = new Date().toISOString();
  const record: FriendshipRecord = {
    id,
    users,
    requesterId: currentUid,
    recipientId: targetUid,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'friendships', id), {
    users: record.users,
    requesterId: record.requesterId,
    recipientId: record.recipientId,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  return record;
}

export async function acceptFriendRequest(
  currentUid: string,
  requesterUid: string,
): Promise<void> {
  const id = makeFriendshipId(currentUid, requesterUid);
  await updateDoc(doc(db, 'friendships', id), {
    status: 'accepted',
    updatedAt: new Date().toISOString(),
  });
}

export async function declineOrCancelFriendRequest(friendshipId: string): Promise<void> {
  await deleteDoc(doc(db, 'friendships', friendshipId));
}

export async function removeFriend(currentUid: string, targetUid: string): Promise<void> {
  const id = makeFriendshipId(currentUid, targetUid);
  await deleteDoc(doc(db, 'friendships', id));
}
