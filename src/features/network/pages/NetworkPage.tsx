'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Link } from '../../_shared/router';
import { canAccessWorld } from '../../_shared/lifeStage';
import { useLifeStage } from '../../_shared/shellAdapter';
import { EmptyState, Skeleton } from '../../_shared/ui/Primitives';
import { StageGate } from '../../_shared/ui/StageGate';
import { EASE_OUT } from '../../../lib/motion';
import { PeerCard } from '../components/PeerCard';
import { PeerProfileDrawer } from '../components/PeerProfileDrawer';
import {
  acceptFriendRequest,
  declineOrCancelFriendRequest,
  loadNetworkingSnapshot,
  removeFriend,
  sendFriendRequest,
} from '../services/networkStore';
import {
  computePeerContext,
  filterPeers,
  getPeerRelationship,
  makeFriendshipId,
} from '../services/peerMatching';
import type { NetworkingSnapshot, PeerFilterState, PeerProfile } from '../types';

type NetworkTab = 'friends' | 'incoming' | 'outgoing' | 'discover';

interface NetworkBridge {
  getNetworkContext?: () => {
    uid: string;
    profile: {
      uid: string;
      displayName: string;
      photoURL: string;
      subRole: string;
      stage: string;
      city: string;
      state: string;
      country: string;
      bio: string;
      interests: string[];
      skills: string[];
      xp: number;
      streak: number;
      communityDiscoverable: boolean;
    };
    showToast?: (message: string, tone?: 'info' | 'error') => void;
  };
  blockPerson?: (targetId: string, targetName: string) => Promise<boolean>;
}

function getBridge(): NetworkBridge {
  if (typeof window === 'undefined') return {};
  return ((window as unknown as { __cm?: NetworkBridge }).__cm ?? {}) as NetworkBridge;
}

const EMPTY_SNAPSHOT: NetworkingSnapshot = {
  myProfile: null,
  friends: [],
  incomingRequests: [],
  outgoingRequests: [],
  discoverPeers: [],
  friendIds: [],
  friendships: [],
  myGoals: [],
  permissionError: false,
};

export function NetworkPage() {
  const [stage] = useLifeStage();
  const [activeTab, setActiveTab] = useState<NetworkTab>('friends');
  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState<NetworkingSnapshot>(EMPTY_SNAPSHOT);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [selectedPeerUid, setSelectedPeerUid] = useState<string | null>(null);

  const [filters, setFilters] = useState<PeerFilterState>({
    query: '',
    sameBranch: false,
    sameTrack: false,
    sameCity: false,
  });

  const [authTick, setAuthTick] = useState(0);
  const [discoverPage, setDiscoverPage] = useState(1);
  const PEERS_PER_PAGE = 10;

  useEffect(() => {
    const onAuthUpdated = () => setAuthTick((n) => n + 1);
    window.addEventListener('cm:auth-updated', onAuthUpdated);
    return () => window.removeEventListener('cm:auth-updated', onAuthUpdated);
  }, []);

  const bridgeCtx = getBridge().getNetworkContext?.();
  const currentUid = bridgeCtx?.uid ?? '';
  const currentProfile = bridgeCtx?.profile ?? null;
  const showToast = bridgeCtx?.showToast;
  const profileRef = useRef(currentProfile);
  profileRef.current = currentProfile;

  const refresh = useCallback(async () => {
    if (!currentUid) {
      setSnapshot(EMPTY_SNAPSHOT);
      setLoading(false);
      return;
    }
    setLoading(true);
    const data = await loadNetworkingSnapshot(currentUid, profileRef.current);
    setSnapshot(data);
    setLoading(false);
  }, [currentUid, authTick]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filteredFriends = useMemo(
    () => filterPeers(snapshot.friends, currentProfile, filters),
    [snapshot.friends, currentProfile, filters],
  );

  const filteredDiscover = useMemo(
    () => filterPeers(snapshot.discoverPeers, currentProfile, filters),
    [snapshot.discoverPeers, currentProfile, filters],
  );

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.sameBranch ||
    filters.sameTrack ||
    filters.sameCity;

  const clearFilters = () =>
    setFilters({ query: '', sameBranch: false, sameTrack: false, sameCity: false });

  const selectedPeer = useMemo(() => {
    if (!selectedPeerUid) return null;
    return (
      snapshot.friends.find((p) => p.uid === selectedPeerUid) ??
      snapshot.discoverPeers.find((p) => p.uid === selectedPeerUid) ??
      snapshot.incomingRequests.find((r) => r.peer.uid === selectedPeerUid)?.peer ??
      snapshot.outgoingRequests.find((r) => r.peer.uid === selectedPeerUid)?.peer ??
      null
    );
  }, [selectedPeerUid, snapshot]);

  if (!canAccessWorld(stage)) {
    return <StageGate />;
  }

  const handleAddFriend = async (peer: PeerProfile) => {
    if (!currentUid) return;
    setBusyUid(peer.uid);
    try {
      await sendFriendRequest(currentUid, peer.uid);
      showToast?.(`Friend request sent to ${peer.displayName}.`);
      await refresh();
    } catch {
      showToast?.('Could not send friend request.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleCancelRequest = async (peer: PeerProfile) => {
    if (!currentUid) return;
    setBusyUid(peer.uid);
    try {
      await declineOrCancelFriendRequest(makeFriendshipId(currentUid, peer.uid));
      showToast?.(`Cancelled friend request to ${peer.displayName}.`);
      await refresh();
    } catch {
      showToast?.('Could not cancel request.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleAcceptRequest = async (peer: PeerProfile) => {
    if (!currentUid) return;
    setBusyUid(peer.uid);
    try {
      await acceptFriendRequest(currentUid, peer.uid);
      showToast?.(`You and ${peer.displayName} are now friends!`);
      await refresh();
    } catch {
      showToast?.('Could not accept friend request.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeclineRequest = async (peer: PeerProfile) => {
    if (!currentUid) return;
    setBusyUid(peer.uid);
    try {
      await declineOrCancelFriendRequest(makeFriendshipId(currentUid, peer.uid));
      showToast?.(`Declined request from ${peer.displayName}.`);
      await refresh();
    } catch {
      showToast?.('Could not decline request.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleRemoveFriend = async (peer: PeerProfile) => {
    if (!currentUid) return;
    setBusyUid(peer.uid);
    try {
      await removeFriend(currentUid, peer.uid);
      if (selectedPeerUid === peer.uid) setSelectedPeerUid(null);
      showToast?.(`Removed ${peer.displayName} from friends.`);
      await refresh();
    } catch {
      showToast?.('Could not remove friend.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleBlockPeer = async (peer: PeerProfile) => {
    const ok = await getBridge().blockPerson?.(peer.uid, peer.displayName);
    if (ok) {
      if (selectedPeerUid === peer.uid) setSelectedPeerUid(null);
      await refresh();
    }
  };

  const tabs: { id: NetworkTab; label: string; count: number }[] = [
    { id: 'friends', label: 'My Friends', count: snapshot.friends.length },
    { id: 'incoming', label: 'Incoming', count: snapshot.incomingRequests.length },
    { id: 'outgoing', label: 'Outgoing', count: snapshot.outgoingRequests.length },
    { id: 'discover', label: 'Discover Peers', count: snapshot.discoverPeers.length },
  ];

  const toggleFilterChip = (key: 'sameBranch' | 'sameTrack' | 'sameCity') => {
    if (!currentProfile) return;
    if (key === 'sameBranch' && !currentProfile.subRole.trim() && !filters.sameBranch) {
      showToast?.('Add your course or role in Profile to filter by Same Branch.');
      return;
    }
    if (key === 'sameTrack' && currentProfile.interests.length === 0 && !filters.sameTrack) {
      showToast?.('Select interests in Profile to filter by Same Career Track.');
      return;
    }
    if (key === 'sameCity' && !currentProfile.city.trim() && !filters.sameCity) {
      showToast?.('Add your city in Profile to filter by Same City.');
      return;
    }
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex flex-col gap-2xl">
      {/* 3-Tab Clean Navigation */}
      <nav aria-label="Networking tabs" className="border-b cm-border flex items-center gap-2xl overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative py-md inline-flex items-center gap-sm font-label text-label-lg whitespace-nowrap transition-colors ${
                isActive ? 'cm-ink font-semibold' : 'cm-muted hover:[color:var(--text)]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full font-mono text-label-sm cm-num ${
                  isActive
                    ? 'cm-primary-soft cm-on-primary-soft'
                    : 'cm-surface-2 cm-muted border cm-border'
                }`}
              >
                {tab.count}
              </span>
              {isActive && (
                <motion.span
                  layoutId="network-tab-indicator"
                  transition={{ duration: 0.24, ease: EASE_OUT }}
                  className="absolute left-0 right-0 bottom-[-1px] h-[2px] rounded-full bg-[color:var(--primary)]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Non-blocking privacy status hint when user's own profile is private */}
      {currentProfile && !currentProfile.communityDiscoverable && (
        <div className="cm-card p-lg flex flex-wrap items-center justify-between gap-md cm-surface-2">
          <div className="flex items-center gap-md min-w-0">
            <span className="material-symbols-outlined text-headline-md cm-muted shrink-0" aria-hidden="true">
              visibility_off
            </span>
            <p className="font-body text-body-md cm-muted">
              Your Networking privacy is set to <strong className="cm-text">Private</strong>. Turn on discoverability in Profile so peers can find you.
            </p>
          </div>
          <Link to="/app/profile" className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md shrink-0">
            Privacy settings
          </Link>
        </div>
      )}

      {/* Search & Filter Pills (shown on Friends & Discover) */}
      {activeTab !== 'incoming' && activeTab !== 'outgoing' && (
        <section className="cm-card p-lg flex flex-col gap-md" aria-label="Search and filter peers">
          <div className="relative">
            <span
              className="material-symbols-outlined text-headline-md cm-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              placeholder="Search by name or college / course…"
              aria-label="Search peers by name or college or course"
              className="cm-input !pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            {(
              [
                { key: 'sameBranch', label: 'Same Branch', icon: 'school' },
                { key: 'sameTrack', label: 'Same Career Track', icon: 'track_changes' },
                { key: 'sameCity', label: 'Same City', icon: 'location_on' },
              ] as const
            ).map((chip) => {
              const selected = filters[chip.key];
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleFilterChip(chip.key)}
                  className={`cm-pill cursor-pointer transition-colors ${
                    selected
                      ? 'cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]'
                      : 'hover:border-[color:var(--primary)]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {chip.icon}
                  </span>
                  <span>{chip.label}</span>
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="cm-nav-link font-label text-label-sm cm-muted ml-auto"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>
      )}

      {snapshot.permissionError && (
        <div className="cm-card p-xl border-[color:var(--warning)] flex flex-wrap items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-sm font-bold cm-text">
              Firestore networking rules need deployment
            </h2>
            <p className="font-body text-body-md cm-muted mt-xs">
              Run <code className="font-mono">firebase deploy --only firestore:rules</code> so peer profiles and friend requests can be read and saved.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : activeTab === 'friends' ? (
        filteredFriends.length === 0 ? (
          <EmptyState
            icon="group"
            title={hasActiveFilters ? 'No friends match your filters' : 'No friends added yet'}
            body={
              hasActiveFilters
                ? 'Try clearing your search or filter pills to see all your friends.'
                : 'Connect with students and peers on your career track to build your circle.'
            }
            action={
              hasActiveFilters ? (
                <button type="button" onClick={clearFilters} className="cm-btn cm-btn-secondary">
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('discover')}
                  className="cm-btn cm-btn-primary"
                >
                  Discover Peers
                </button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {filteredFriends.map((peer) => (
              <PeerCard
                key={peer.uid}
                peer={peer}
                relationship="friends"
                context={computePeerContext(currentProfile, peer, snapshot.friendIds)}
                busy={busyUid === peer.uid}
                onOpenProfile={(p) => setSelectedPeerUid(p.uid)}
              />
            ))}
          </div>
        )
      ) : activeTab === 'incoming' || activeTab === 'outgoing' ? (
        (activeTab === 'incoming' ? snapshot.incomingRequests : snapshot.outgoingRequests).length === 0 ? (
          <EmptyState
            icon="mark_email_unread"
            title={activeTab === 'incoming' ? 'No incoming requests' : 'No outgoing requests'}
            body={
              activeTab === 'incoming'
                ? 'When someone sends you a friend request, it will appear here.'
                : 'Friend requests you send will appear here until they are accepted or cancelled.'
            }
            action={
              <button
                type="button"
                onClick={() => setActiveTab('discover')}
                className="cm-btn cm-btn-primary"
              >
                Discover Peers
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {(activeTab === 'incoming' ? snapshot.incomingRequests : snapshot.outgoingRequests).map(({ peer }) => (
              <PeerCard
                key={peer.uid}
                peer={peer}
                relationship={activeTab === 'incoming' ? 'incoming' : 'outgoing'}
                context={computePeerContext(currentProfile, peer, snapshot.friendIds)}
                busy={busyUid === peer.uid}
                onOpenProfile={(p) => setSelectedPeerUid(p.uid)}
                onAcceptRequest={activeTab === 'incoming' ? (p) => void handleAcceptRequest(p) : undefined}
                onDeclineRequest={activeTab === 'incoming' ? (p) => void handleDeclineRequest(p) : undefined}
                onCancelRequest={activeTab === 'outgoing' ? (p) => void handleCancelRequest(p) : undefined}
              />
            ))}
          </div>
        )
      ) : filteredDiscover.length === 0 ? (
        <EmptyState
          icon="person_search"
          title={hasActiveFilters ? 'No peers match your filters' : 'No other users yet'}
          body={
            hasActiveFilters
              ? 'Try removing a filter pill or broadening your search.'
              : 'People related through interests, stage, city, or the wider CareerMitra community will appear here.'
          }
          action={
            hasActiveFilters ? (
              <button type="button" onClick={clearFilters} className="cm-btn cm-btn-secondary">
                Clear filters
              </button>
            ) : (
              <Link to="/app/profile" className="cm-btn cm-btn-secondary">
                Manage Profile Privacy
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {filteredDiscover
              .slice((discoverPage - 1) * PEERS_PER_PAGE, discoverPage * PEERS_PER_PAGE)
              .map((peer) => (
              <PeerCard
                key={peer.uid}
                peer={peer}
                relationship={getPeerRelationship(currentUid, peer.uid, snapshot.friendships)}
                context={computePeerContext(currentProfile, peer, snapshot.friendIds)}
                busy={busyUid === peer.uid}
                onOpenProfile={(p) => setSelectedPeerUid(p.uid)}
                onAddFriend={(p) => void handleAddFriend(p)}
                onCancelRequest={(p) => void handleCancelRequest(p)}
                onAcceptRequest={(p) => void handleAcceptRequest(p)}
                onDeclineRequest={(p) => void handleDeclineRequest(p)}
              />
            ))}
          </div>
          {filteredDiscover.length > PEERS_PER_PAGE && (
            <div className="flex items-center justify-between gap-md pt-md mt-md border-t cm-border">
              <button
                type="button"
                className="cm-btn cm-btn-secondary cm-btn-sm"
                disabled={discoverPage <= 1}
                onClick={() => setDiscoverPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <span className="font-body text-body-sm cm-muted">
                Page {discoverPage} of {Math.ceil(filteredDiscover.length / PEERS_PER_PAGE)} ({filteredDiscover.length} peers)
              </span>
              <button
                type="button"
                className="cm-btn cm-btn-secondary cm-btn-sm"
                disabled={discoverPage >= Math.ceil(filteredDiscover.length / PEERS_PER_PAGE)}
                onClick={() => setDiscoverPage((p) => Math.min(Math.ceil(filteredDiscover.length / PEERS_PER_PAGE), p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <PeerProfileDrawer
        peer={selectedPeer}
        relationship={
          selectedPeer
            ? getPeerRelationship(currentUid, selectedPeer.uid, snapshot.friendships)
            : 'none'
        }
        context={
          selectedPeer
            ? computePeerContext(currentProfile, selectedPeer, snapshot.friendIds)
            : null
        }
        myGoals={snapshot.myGoals}
        allPeers={[
          ...(snapshot.myProfile ? [snapshot.myProfile] : []),
          ...snapshot.friends,
          ...snapshot.discoverPeers,
        ]}
        busy={selectedPeer ? busyUid === selectedPeer.uid : false}
        onClose={() => setSelectedPeerUid(null)}
        onSelectPeer={(uid) => {
          if (uid !== currentUid) setSelectedPeerUid(uid);
        }}
        onAddFriend={(p) => void handleAddFriend(p)}
        onCancelRequest={(p) => void handleCancelRequest(p)}
        onAcceptRequest={(p) => void handleAcceptRequest(p)}
        onDeclineRequest={(p) => void handleDeclineRequest(p)}
        onRemoveFriend={(p) => void handleRemoveFriend(p)}
        onBlockPeer={(p) => void handleBlockPeer(p)}
      />
    </div>
  );
}
