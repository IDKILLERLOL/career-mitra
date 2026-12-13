import type {
  FriendshipRecord,
  PeerContextInfo,
  PeerFilterState,
  PeerProfile,
  PeerRelationship,
  PublicGoalSummary,
} from '../types';
import { describeSharedTags, sharedTags } from '../../_shared/tags';

const BRANCH_STOPWORDS = new Set([
  'in',
  'of',
  'at',
  'and',
  'the',
  'for',
  'with',
  'diploma',
  'btech',
  'b',
  'tech',
  'be',
  'bsc',
  'msc',
  'mtech',
  'm',
  'ba',
  'ma',
  'bba',
  'mba',
  'bca',
  'mca',
  'year',
  'yr',
  'sem',
  'semester',
  'student',
  '1st',
  '2nd',
  '3rd',
  '4th',
  'first',
  'second',
  'third',
  'fourth',
  'college',
  'institute',
  'university',
  'school',
]);

export function makeFriendshipId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export function getPeerRelationship(
  currentUid: string,
  targetUid: string,
  friendships: FriendshipRecord[],
): PeerRelationship {
  const rec = friendships.find(
    (f) => f.users.includes(currentUid) && f.users.includes(targetUid),
  );
  if (!rec) return 'none';
  if (rec.status === 'accepted') return 'friends';
  return rec.requesterId === currentUid ? 'outgoing' : 'incoming';
}

export function getSharedTracks(myInterests: string[] = [], peerInterests: string[] = []): string[] {
  const myNormalized = new Map<string, string>();
  for (const item of myInterests) {
    const clean = item.trim();
    if (clean) myNormalized.set(clean.toLowerCase(), clean);
  }
  const shared: string[] = [];
  const seen = new Set<string>();
  for (const item of peerInterests) {
    const clean = item.trim();
    const key = clean.toLowerCase();
    if (clean && myNormalized.has(key) && !seen.has(key)) {
      seen.add(key);
      shared.push(myNormalized.get(key) ?? clean);
    }
  }
  return shared;
}

/**
 * Interests and skills are stored in separate profile fields, so a peer who
 * lists "React" as a skill should still match a user who lists it as an
 * interest. This is the tag set used to rank Discover Peers.
 */
export function getSharedInterestSkillTags(
  currentUser: Pick<PeerProfile, 'interests' | 'skills'> | null,
  peer: Pick<PeerProfile, 'interests' | 'skills'>,
): string[] {
  if (!currentUser) return [];
  return sharedTags(
    [...(currentUser.interests ?? []), ...(currentUser.skills ?? [])],
    [...(peer.interests ?? []), ...(peer.skills ?? [])],
  );
}

function extractBranchTokens(value?: string): string[] {
  if (!value) return [];
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !BRANCH_STOPWORDS.has(token));
}

export function isSameBranch(mySubRole?: string, peerSubRole?: string): boolean {
  const a = (mySubRole ?? '').trim().toLowerCase();
  const b = (peerSubRole ?? '').trim().toLowerCase();
  if (!a || !b) return false;
  if (a === b) return true;

  const tokensA = extractBranchTokens(a);
  const tokensB = new Set(extractBranchTokens(b));
  if (tokensA.length === 0 || tokensB.size === 0) return false;
  return tokensA.some((token) => tokensB.has(token));
}

export function isSameCity(myCity?: string, peerCity?: string): boolean {
  const a = (myCity ?? '').trim().toLowerCase();
  const b = (peerCity ?? '').trim().toLowerCase();
  return Boolean(a && b && a === b);
}

export function getMutualFriendCount(
  myFriendIds: string[],
  peerFriendIds: string[],
  currentUid: string,
  peerUid: string,
): number {
  const mySet = new Set(myFriendIds);
  let count = 0;
  for (const id of peerFriendIds) {
    if (id !== currentUid && id !== peerUid && mySet.has(id)) {
      count += 1;
    }
  }
  return count;
}

export function computePeerContext(
  currentUser: Pick<PeerProfile, 'uid' | 'subRole' | 'city' | 'interests' | 'skills'> | null,
  peer: PeerProfile,
  myFriendIds: string[],
): PeerContextInfo {
  const sharedTracks = currentUser
    ? getSharedTracks(currentUser.interests, peer.interests)
    : [];
  const sharedTagList = getSharedInterestSkillTags(currentUser, peer);
  const mutualFriendCount =
    currentUser && peer.communityDiscoverable
      ? getMutualFriendCount(myFriendIds, peer.friendIds, currentUser.uid, peer.uid)
      : 0;
  const sameBranch = currentUser ? isSameBranch(currentUser.subRole, peer.subRole) : false;
  const sameCity = currentUser ? isSameCity(currentUser.city, peer.city) : false;

  const tagLabel = describeSharedTags(sharedTagList);
  const trackLabel = sharedTracks.length > 0 ? `Same Track: ${sharedTracks[0]}` : null;
  const mutualLabel =
    mutualFriendCount > 0
      ? `${mutualFriendCount} Mutual Friend${mutualFriendCount === 1 ? '' : 's'}`
      : null;

  let primaryTag: string | null = null;
  let secondaryTag: string | null = null;

  if (tagLabel) {
    primaryTag = tagLabel;
    if (mutualLabel) secondaryTag = mutualLabel;
    else if (sameCity && peer.city) secondaryTag = `Same City: ${peer.city}`;
    else if (sameBranch) secondaryTag = 'Same Branch';
  } else if (trackLabel) {
    primaryTag = trackLabel;
    if (mutualLabel) secondaryTag = mutualLabel;
  } else if (mutualLabel) {
    primaryTag = mutualLabel;
  } else if (sameBranch) {
    primaryTag = 'Same Branch';
  } else if (sameCity && peer.city) {
    primaryTag = `Same City: ${peer.city}`;
  } else if (peer.interests.length > 0) {
    primaryTag = `Interest: ${peer.interests[0]}`;
  } else {
    primaryTag = 'Suggested for you';
  }

  return {
    sharedTracks,
    sharedTags: sharedTagList,
    sharedTagCount: sharedTagList.length,
    mutualFriendCount,
    sameBranch,
    sameCity,
    primaryTag,
    secondaryTag,
  };
}

export function filterPeers(
  peers: PeerProfile[],
  currentUser: Pick<PeerProfile, 'uid' | 'subRole' | 'city' | 'interests'> | null,
  filters: PeerFilterState,
): PeerProfile[] {
  const q = filters.query.trim().toLowerCase();

  return peers.filter((peer) => {
    if (q) {
      const haystack = [
        peer.displayName,
        peer.subRole ?? '',
        peer.headline ?? '',
        peer.education ?? '',
        peer.city ?? '',
        ...peer.skills,
        ...peer.interests,
      ];
      if (!haystack.some((val) => val.toLowerCase().includes(q))) return false;
    }

    if (filters.sameBranch) {
      if (!currentUser || !isSameBranch(currentUser.subRole, peer.subRole)) return false;
    }

    if (filters.sameTrack) {
      if (!currentUser || getSharedTracks(currentUser.interests, peer.interests).length === 0) {
        return false;
      }
    }

    if (filters.sameCity) {
      if (!currentUser || !isSameCity(currentUser.city, peer.city)) return false;
    }

    return true;
  });
}

export function getSharedGoals(
  myGoals: PublicGoalSummary[],
  peerGoals: PublicGoalSummary[],
): PublicGoalSummary[] {
  if (!myGoals.length || !peerGoals.length) return [];
  const myCategories = new Set(
    myGoals.map((g) => g.category.trim().toLowerCase()).filter(Boolean),
  );
  const myWords = new Set(
    myGoals
      .flatMap((g) => g.title.toLowerCase().split(/\W+/))
      .filter((w) => w.length >= 4),
  );

  return peerGoals.filter((pg) => {
    const cat = pg.category.trim().toLowerCase();
    if (cat && myCategories.has(cat)) return true;
    const words = pg.title.toLowerCase().split(/\W+/);
    return words.some((w) => w.length >= 4 && myWords.has(w));
  });
}
