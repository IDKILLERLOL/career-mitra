'use client';

import { getInitials } from '../../../lib/stages';
import type { PeerContextInfo, PeerProfile, PeerRelationship } from '../types';

const STAGE_LABELS: Record<string, string> = {
  student: 'Student',
  'young-pro': 'Young Pro',
  adult: 'Adult',
};

interface PeerCardProps {
  peer: PeerProfile;
  relationship: PeerRelationship;
  context: PeerContextInfo;
  busy?: boolean;
  onOpenProfile: (peer: PeerProfile) => void;
  onAddFriend?: (peer: PeerProfile) => void;
  onCancelRequest?: (peer: PeerProfile) => void;
  onAcceptRequest?: (peer: PeerProfile) => void;
  onDeclineRequest?: (peer: PeerProfile) => void;
}

export function PeerCard({
  peer,
  relationship,
  context,
  busy = false,
  onOpenProfile,
  onAddFriend,
  onCancelRequest,
  onAcceptRequest,
  onDeclineRequest,
}: PeerCardProps) {
  const courseOrStage =
    (peer.subRole && peer.subRole.trim()) ||
    (peer.stage && STAGE_LABELS[peer.stage]) ||
    '';
  const activeTrack = context.sharedTracks[0] || peer.interests[0] || '';

  return (
    <article className="cm-card cm-shadow-1 p-xl flex flex-col justify-between gap-lg transition-colors hover:border-[color:var(--primary)]">
      <button
        type="button"
        onClick={() => onOpenProfile(peer)}
        className="w-full text-left flex items-start gap-md focus-visible:outline-none group"
        aria-label={`View ${peer.displayName}'s profile`}
      >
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

        <div className="min-w-0 flex-1 flex flex-col gap-xs">
          <div className="flex flex-wrap items-center gap-sm">
            <h3 className="font-headline text-headline-sm font-bold cm-text truncate group-hover:[color:var(--primary)] transition-colors">
              {peer.displayName}
            </h3>
            {peer.isSample && (
              <span className="cm-pill !py-0.5 !px-sm text-label-sm cm-surface-2 cm-muted">
                Sample
              </span>
            )}
            {activeTrack && (
              <span className="cm-pill !py-0.5 !px-sm text-label-sm cm-primary-soft cm-on-primary-soft border-transparent">
                {activeTrack}
              </span>
            )}
          </div>

          {(peer.headline || courseOrStage) && (
            <p className="font-body text-body-md cm-muted line-clamp-2">
              {peer.headline || courseOrStage}
            </p>
          )}

          {(courseOrStage || peer.city || peer.friendIds.length > 0) && (
            <p className="font-label text-label-sm cm-muted truncate">
              {[
                peer.headline && courseOrStage ? courseOrStage : '',
                peer.city || '',
                peer.friendIds.length > 0
                  ? `${peer.friendIds.length} ${peer.friendIds.length === 1 ? 'friend' : 'friends'}`
                  : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}

          {(context.primaryTag || context.secondaryTag) && (
            <div className="flex flex-wrap items-center gap-sm pt-xs">
              {context.primaryTag && (
                <span className="inline-flex items-center gap-1 font-label text-label-sm cm-ink">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {context.sharedTagCount > 0 || context.sharedTracks.length > 0
                      ? 'auto_awesome'
                      : 'group'}
                  </span>
                  <span>{context.primaryTag}</span>
                </span>
              )}
              {context.secondaryTag && (
                <span className="font-label text-label-sm cm-muted">
                  · {context.secondaryTag}
                </span>
              )}
            </div>
          )}
        </div>
      </button>

      <div className="pt-md border-t cm-border flex items-center justify-between gap-sm">
        <button
          type="button"
          onClick={() => onOpenProfile(peer)}
          className="cm-nav-link font-label text-label-md cm-muted"
        >
          View profile
        </button>

        <div className="flex items-center gap-sm shrink-0">
          {relationship === 'incoming' ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDeclineRequest?.(peer)}
                className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
              >
                Decline
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onAcceptRequest?.(peer)}
                className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md font-label text-label-md"
              >
                Accept
              </button>
            </>
          ) : relationship === 'outgoing' ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onCancelRequest?.(peer)}
              title="Click to cancel request"
              className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                schedule
              </span>
              <span>Requested</span>
            </button>
          ) : relationship === 'friends' ? (
            <button
              type="button"
              onClick={() => onOpenProfile(peer)}
              className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md font-label text-label-md cm-success-ink"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
              <span>Friends</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAddFriend?.(peer)}
              className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person_add
              </span>
              <span>Add Friend</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
