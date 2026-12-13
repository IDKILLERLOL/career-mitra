export interface PublicGoalSummary {
  title: string;
  category: string;
  progress: number;
}

export interface PeerProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  subRole?: string;
  headline?: string;
  education?: string;
  experience?: string;
  stage?: string;
  city?: string;
  state?: string;
  country?: string;
  bio?: string;
  interests: string[];
  skills: string[];
  xp: number;
  streak: number;
  publicGoals: PublicGoalSummary[];
  friendIds: string[];
  communityDiscoverable: boolean;
  isSample?: boolean;
  updatedAt?: string;
}

export type FriendshipStatus = 'pending' | 'accepted';

export interface FriendshipRecord {
  id: string;
  users: [string, string];
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
  createdAt: string;
  updatedAt: string;
}

export type PeerRelationship = 'none' | 'outgoing' | 'incoming' | 'friends';

export interface PeerFilterState {
  query: string;
  sameBranch: boolean;
  sameTrack: boolean;
  sameCity: boolean;
}

export interface PeerContextInfo {
  sharedTracks: string[];
  /** Interests + skills this peer has in common with the signed-in user. */
  sharedTags: string[];
  sharedTagCount: number;
  mutualFriendCount: number;
  sameBranch: boolean;
  sameCity: boolean;
  primaryTag: string | null;
  secondaryTag: string | null;
}

export interface NetworkingSnapshot {
  myProfile: PeerProfile | null;
  friends: PeerProfile[];
  incomingRequests: { friendship: FriendshipRecord; peer: PeerProfile }[];
  outgoingRequests: { friendship: FriendshipRecord; peer: PeerProfile }[];
  discoverPeers: PeerProfile[];
  friendIds: string[];
  friendships: FriendshipRecord[];
  myGoals: PublicGoalSummary[];
  permissionError: boolean;
}
