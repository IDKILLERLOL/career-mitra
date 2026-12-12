import { describe, expect, it } from 'vitest';
import networkPageSource from '../pages/NetworkPage.tsx?raw';
import peerCardSource from '../components/PeerCard.tsx?raw';
import peerDrawerSource from '../components/PeerProfileDrawer.tsx?raw';
import networkStoreSource from '../services/networkStore.ts?raw';
import {
  computePeerContext,
  filterPeers,
  getMutualFriendCount,
  getPeerRelationship,
  getSharedGoals,
  getSharedTracks,
  isSameBranch,
  isSameCity,
  makeFriendshipId,
} from '../services/peerMatching';
import type { FriendshipRecord, PeerProfile } from '../types';

function makePeer(overrides: Partial<PeerProfile> = {}): PeerProfile {
  return {
    uid: 'u-peer',
    displayName: 'Test Peer',
    photoURL: '',
    subRole: 'Diploma in CSE',
    stage: 'student',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    bio: '',
    interests: ['Web Development'],
    skills: ['JavaScript'],
    xp: 120,
    streak: 4,
    publicGoals: [{ title: 'Build React portfolio', category: 'Career', progress: 50 }],
    friendIds: [],
    communityDiscoverable: true,
    ...overrides,
  };
}

describe('peerMatching helpers', () => {
  it('generates canonical symmetric friendship IDs', () => {
    expect(makeFriendshipId('uid-b', 'uid-a')).toBe('uid-a_uid-b');
    expect(makeFriendshipId('uid-a', 'uid-b')).toBe('uid-a_uid-b');
  });

  it('resolves peer relationship states accurately', () => {
    const friendships: FriendshipRecord[] = [
      {
        id: 'me_u1',
        users: ['me', 'u1'],
        requesterId: 'me',
        recipientId: 'u1',
        status: 'pending',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: 'me_u2',
        users: ['me', 'u2'],
        requesterId: 'u2',
        recipientId: 'me',
        status: 'pending',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-01',
      },
      {
        id: 'me_u3',
        users: ['me', 'u3'],
        requesterId: 'u3',
        recipientId: 'me',
        status: 'accepted',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-02',
      },
    ];

    expect(getPeerRelationship('me', 'u1', friendships)).toBe('outgoing');
    expect(getPeerRelationship('me', 'u2', friendships)).toBe('incoming');
    expect(getPeerRelationship('me', 'u3', friendships)).toBe('friends');
    expect(getPeerRelationship('me', 'u4', friendships)).toBe('none');
  });

  it('matches branch across degree prefixes without false positives', () => {
    expect(isSameBranch('Diploma in CSE', 'B.Tech CSE')).toBe(true);
    expect(isSameBranch('Computer Science', 'computer science')).toBe(true);
    expect(isSameBranch('Diploma in CSE', 'Mechanical Engineering')).toBe(false);
    expect(isSameBranch('', 'B.Tech CSE')).toBe(false);
  });

  it('computes shared tracks, mutual friends, and respects privacy in context', () => {
    const me = makePeer({
      uid: 'me',
      subRole: 'B.Tech CSE',
      city: 'Pune',
      interests: ['Web Development', 'Data Science'],
    });
    const peer = makePeer({
      uid: 'p1',
      interests: ['Web Development'],
      friendIds: ['f1', 'f2', 'me', 'p1'],
      communityDiscoverable: true,
    });

    expect(getSharedTracks(me.interests, peer.interests)).toEqual(['Web Development']);
    expect(isSameCity(me.city, peer.city)).toBe(true);
    expect(getMutualFriendCount(['f1', 'f2', 'f3'], peer.friendIds, 'me', 'p1')).toBe(2);

    const ctx = computePeerContext(me, peer, ['f1', 'f2', 'f3']);
    expect(ctx.primaryTag).toBe('Same Track: Web Development');
    expect(ctx.secondaryTag).toBe('2 Mutual Friends');

    const privatePeer = makePeer({
      uid: 'p2',
      interests: [],
      friendIds: ['f1'],
      communityDiscoverable: false,
    });
    const privateCtx = computePeerContext(me, privatePeer, ['f1']);
    expect(privateCtx.mutualFriendCount).toBe(0);
  });

  it('filters peers by search query and branch/track/city chips', () => {
    const me = makePeer({
      uid: 'me',
      subRole: 'Diploma in CSE',
      city: 'Pune',
      interests: ['Web Development'],
    });
    const peers = [
      makePeer({ uid: '1', displayName: 'Aarav Kulkarni', subRole: 'B.Tech CSE', city: 'Pune', interests: ['Web Development'] }),
      makePeer({ uid: '2', displayName: 'Diya Nair', subRole: 'B.Com Accounting', city: 'Mumbai', interests: ['Finance & Investing'] }),
    ];

    expect(filterPeers(peers, me, { query: 'Aarav', sameBranch: false, sameTrack: false, sameCity: false }).map((p) => p.uid)).toEqual(['1']);
    expect(filterPeers(peers, me, { query: 'Accounting', sameBranch: false, sameTrack: false, sameCity: false }).map((p) => p.uid)).toEqual(['2']);
    expect(filterPeers(peers, me, { query: '', sameBranch: true, sameTrack: true, sameCity: true }).map((p) => p.uid)).toEqual(['1']);
  });

  it('identifies shared goals by category or keyword', () => {
    const myGoals = [{ title: 'Complete TypeScript project', category: 'Career', progress: 40 }];
    const peerGoals = [
      { title: 'Build portfolio', category: 'Career', progress: 60 },
      { title: 'Save emergency fund', category: 'Financial', progress: 20 },
    ];
    expect(getSharedGoals(myGoals, peerGoals)).toEqual([peerGoals[0]]);
  });
});

describe('Networking module invariants', () => {
  it('contains no messaging/chat UI or mock user fixtures', () => {
    for (const src of [networkPageSource, peerCardSource, peerDrawerSource, networkStoreSource]) {
      expect(src).not.toMatch(/recordSentMessage|Send message|Direct Message|chat/i);
      expect(src).not.toMatch(/PEOPLE_DIRECTORY|MOCK_|DUMMY_|SAMPLE_USERS/);
    }
  });
});
