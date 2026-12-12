'use client';

import { useEffect, useState } from 'react';
import { getInitials } from '../../../lib/stages';
import { getSharedGoals } from '../services/peerMatching';
import type { PeerContextInfo, PeerProfile, PeerRelationship, PublicGoalSummary } from '../types';

const STAGE_LABELS: Record<string, string> = {
  student: 'Student',
  'young-pro': 'Young Pro',
  adult: 'Adult',
};

interface PeerProfileDrawerProps {
  peer: PeerProfile | null;
  relationship: PeerRelationship;
  context: PeerContextInfo | null;
  myGoals: PublicGoalSummary[];
  allPeers?: PeerProfile[];
  busy?: boolean;
  onClose: () => void;
  onSelectPeer?: (uid: string) => void;
  onAddFriend: (peer: PeerProfile) => void;
  onCancelRequest: (peer: PeerProfile) => void;
  onAcceptRequest: (peer: PeerProfile) => void;
  onDeclineRequest: (peer: PeerProfile) => void;
  onRemoveFriend: (peer: PeerProfile) => void;
  onBlockPeer?: (peer: PeerProfile) => void;
}

export function PeerProfileDrawer({
  peer,
  relationship,
  context,
  myGoals,
  allPeers = [],
  busy = false,
  onClose,
  onSelectPeer,
  onAddFriend,
  onCancelRequest,
  onAcceptRequest,
  onDeclineRequest,
  onRemoveFriend,
  onBlockPeer,
}: PeerProfileDrawerProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    setConfirmRemove(false);
  }, [peer?.uid]);

  useEffect(() => {
    if (!peer || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [peer, onClose]);

  if (!peer) return null;

  const isPublic = peer.communityDiscoverable === true;
  const sharedGoals = isPublic ? getSharedGoals(myGoals, peer.publicGoals) : [];
  const otherGoals = isPublic
    ? peer.publicGoals.filter((g) => !sharedGoals.includes(g))
    : [];
  const subtitleParts = isPublic
    ? [peer.subRole, peer.city].filter(Boolean)
    : [];
  const peerById = new Map(allPeers.map((p) => [p.uid, p]));
  const resolvedFriends = isPublic
    ? Array.from(new Set(peer.friendIds))
        .map((fid) => peerById.get(fid))
        .filter((p): p is PeerProfile => Boolean(p))
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={`${peer.displayName} profile`}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full md:max-w-lg max-h-[90vh] md:max-h-full cm-surface border-t md:border-t-0 md:border-l cm-border flex flex-col cm-shadow-2">
        <header className="px-2xl py-lg border-b cm-border flex items-start justify-between gap-md">
          <div className="flex items-center gap-md min-w-0">
            {peer.photoURL ? (
              <img
                src={peer.photoURL}
                alt=""
                className="w-12 h-12 rounded-full object-cover shrink-0 cm-border border"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span
                className="w-12 h-12 rounded-full shrink-0 cm-primary-soft cm-on-primary-soft border cm-border flex items-center justify-center font-headline text-headline-sm font-bold"
                aria-hidden="true"
              >
                {getInitials(peer.displayName)}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-sm">
                <h2 className="font-headline text-headline-md font-bold cm-text truncate">
                  {peer.displayName}
                </h2>
                {peer.isSample && (
                  <span className="cm-pill !py-0.5 !px-sm text-label-sm cm-surface-2 cm-muted">
                    Sample profile
                  </span>
                )}
              </div>
              {subtitleParts.length > 0 && (
                <p className="font-body text-body-md cm-muted truncate">
                  {subtitleParts.join(' · ')}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile drawer"
            className="cm-theme-toggle !w-10 !h-10 cm-surface-2 border cm-border cm-text shrink-0"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-2xl py-xl flex flex-col gap-xl">
          {!isPublic ? (
            <div className="p-xl rounded-sm cm-surface-2 border cm-border flex items-start gap-md">
              <span className="material-symbols-outlined text-headline-md cm-muted shrink-0" aria-hidden="true">
                lock
              </span>
              <div>
                <p className="font-headline text-headline-sm font-bold cm-text">
                  Profile details are private
                </p>
                <p className="font-body text-body-md cm-muted mt-xs">
                  {peer.displayName} has set their Networking privacy to private. Their career track, milestones, and goals are hidden.
                </p>
              </div>
            </div>
          ) : (
            <>
              {(context?.primaryTag || context?.secondaryTag) && (
                <div className="flex flex-wrap items-center gap-sm">
                  {context.primaryTag && (
                    <span className="cm-pill cm-primary-soft cm-on-primary-soft border-transparent font-label text-label-sm">
                      {context.primaryTag}
                    </span>
                  )}
                  {context.secondaryTag && (
                    <span className="cm-pill font-label text-label-sm cm-text">
                      {context.secondaryTag}
                    </span>
                  )}
                </div>
              )}

              {/* Current Track */}
              <section className="flex flex-col gap-sm">
                <h3 className="font-label text-label-sm uppercase tracking-wider cm-muted">
                  Current track
                </h3>
                <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                  <div className="flex flex-wrap items-center gap-sm">
                    {peer.stage && (
                      <span className="cm-pill font-label text-label-sm cm-text">
                        {STAGE_LABELS[peer.stage] || peer.stage}
                      </span>
                    )}
                    {peer.interests.map((track) => (
                      <span
                        key={track}
                        className={`cm-pill font-label text-label-sm ${
                          context?.sharedTracks.includes(track)
                            ? 'cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]'
                            : 'cm-text'
                        }`}
                      >
                        {track}
                      </span>
                    ))}
                  </div>
                  {peer.headline && (
                    <p className="font-label text-label-md cm-text">{peer.headline}</p>
                  )}
                  {peer.bio ? (
                    <p className="font-body text-body-md cm-text">{peer.bio}</p>
                  ) : (
                    !peer.interests.length &&
                    !peer.headline && (
                      <p className="font-body text-body-md cm-muted">
                        No career track added yet.
                      </p>
                    )
                  )}
                </div>
              </section>

              {(peer.education || peer.experience) && (
                <section className="flex flex-col gap-sm">
                  <h3 className="font-label text-label-sm uppercase tracking-wider cm-muted">
                    Education &amp; experience
                  </h3>
                  <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                    {peer.education && (
                      <div>
                        <p className="font-label text-label-sm cm-muted">Education</p>
                        <p className="font-body text-body-md cm-text mt-0.5">{peer.education}</p>
                      </div>
                    )}
                    {peer.experience && (
                      <div>
                        <p className="font-label text-label-sm cm-muted">Experience</p>
                        <p className="font-body text-body-md cm-text mt-0.5">{peer.experience}</p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Public Career Milestones */}
              <section className="flex flex-col gap-sm">
                <h3 className="font-label text-label-sm uppercase tracking-wider cm-muted">
                  Public career milestones
                </h3>
                <div className="grid grid-cols-2 gap-md">
                  <div className="p-md rounded-sm cm-surface-2 border cm-border flex items-center gap-sm">
                    <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                      bolt
                    </span>
                    <div>
                      <p className="font-mono text-headline-sm font-bold cm-text cm-num">
                        {peer.xp.toLocaleString('en-IN')}
                      </p>
                      <p className="font-label text-label-sm cm-muted">XP earned</p>
                    </div>
                  </div>
                  <div className="p-md rounded-sm cm-surface-2 border cm-border flex items-center gap-sm">
                    <span className="material-symbols-outlined text-headline-md cm-accent-ink" data-fill="1" aria-hidden="true">
                      local_fire_department
                    </span>
                    <div>
                      <p className="font-mono text-headline-sm font-bold cm-text cm-num">
                        {peer.streak}-day
                      </p>
                      <p className="font-label text-label-sm cm-muted">Learning streak</p>
                    </div>
                  </div>
                </div>

                {peer.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-sm pt-xs">
                    {peer.skills.map((skill) => (
                      <span key={skill} className="cm-pill cm-primary-soft cm-on-primary-soft">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          verified
                        </span>
                        <span className="font-label text-label-sm">{skill}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-body-md cm-muted">
                    No verified skills unlocked yet.
                  </p>
                )}
              </section>

              {/* Shared Goals */}
              <section className="flex flex-col gap-sm">
                <h3 className="font-label text-label-sm uppercase tracking-wider cm-muted">
                  {sharedGoals.length > 0 ? 'Shared & public goals' : 'Public goals'}
                </h3>
                {peer.publicGoals.length === 0 ? (
                  <p className="font-body text-body-md cm-muted">
                    No public goals shared yet.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-sm">
                    {sharedGoals.map((goal, idx) => (
                      <li
                        key={`shared-${goal.title}-${idx}`}
                        className="p-md rounded-sm cm-primary-soft border border-[color:var(--primary)] flex flex-col gap-xs"
                      >
                        <div className="flex items-center justify-between gap-sm">
                          <span className="font-label text-label-md cm-text font-semibold">
                            {goal.title}
                          </span>
                          <span className="font-mono text-label-sm cm-on-primary-soft cm-num">
                            {goal.progress}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-sm">
                          <span className="font-label text-label-sm cm-on-primary-soft">
                            Shared goal · {goal.category}
                          </span>
                        </div>
                      </li>
                    ))}
                    {otherGoals.map((goal, idx) => (
                      <li
                        key={`goal-${goal.title}-${idx}`}
                        className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs"
                      >
                        <div className="flex items-center justify-between gap-sm">
                          <span className="font-label text-label-md cm-text">{goal.title}</span>
                          <span className="font-mono text-label-sm cm-muted cm-num">
                            {goal.progress}%
                          </span>
                        </div>
                        <span className="font-label text-label-sm cm-muted">{goal.category}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Friend Connections */}
              <section className="flex flex-col gap-sm">
                <h3 className="font-label text-label-sm uppercase tracking-wider cm-muted">
                  Friends ({peer.friendIds.length})
                </h3>
                {resolvedFriends.length === 0 ? (
                  <p className="font-body text-body-md cm-muted">
                    {peer.friendIds.length > 0
                      ? `${peer.friendIds.length} connected peer(s)`
                      : 'No friend connections yet.'}
                  </p>
                ) : (
                  <ul className="flex flex-wrap gap-sm">
                    {resolvedFriends.map((friend) => (
                      <li key={friend.uid}>
                        <button
                          type="button"
                          onClick={() => onSelectPeer?.(friend.uid)}
                          className="cm-pill cursor-pointer hover:border-[color:var(--primary)]"
                        >
                          <span className="font-label text-label-sm cm-text">
                            {friend.displayName}
                          </span>
                          {friend.subRole && (
                            <span className="font-label text-label-sm cm-muted">
                              · {friend.subRole.split('·')[0].trim()}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>

        <footer className="px-2xl py-lg border-t cm-border cm-surface-2 flex flex-wrap items-center justify-between gap-md">
          <div className="flex items-center gap-sm">
            {relationship === 'friends' ? (
              confirmRemove ? (
                <div className="flex items-center gap-sm">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRemoveFriend(peer)}
                    className="cm-btn cm-btn-danger !min-h-[38px] !py-xs !px-md font-label text-label-md"
                  >
                    Confirm remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(false)}
                    className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
                >
                  Remove friend
                </button>
              )
            ) : relationship === 'incoming' ? (
              <div className="flex items-center gap-sm">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onAcceptRequest(peer)}
                  className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md font-label text-label-md"
                >
                  Accept request
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDeclineRequest(peer)}
                  className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
                >
                  Decline
                </button>
              </div>
            ) : relationship === 'outgoing' ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onCancelRequest(peer)}
                className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
              >
                Cancel request
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => onAddFriend(peer)}
                className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md font-label text-label-md"
              >
                Add Friend
              </button>
            )}
          </div>

          {onBlockPeer && (
            <button
              type="button"
              onClick={() => onBlockPeer(peer)}
              className="font-label text-label-sm cm-muted hover:[color:var(--danger)] px-sm py-xs"
            >
              Block person
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
