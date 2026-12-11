import type { SourceTier } from './types';

export interface TierMeta {
  tier: SourceTier;
  label: string;
  shortLabel: string;
  icon: string;
  dotClass: string;
  textClass: string;
  borderClass: string;
  description: string;
}

export const TIER_META: Record<SourceTier, TierMeta> = {
  T1: {
    tier: 'T1',
    label: 'Verified',
    shortLabel: 'T1 · Verified',
    icon: 'verified',
    dotClass: 'bg-success',
    textClass: 'text-success',
    borderClass: 'border-success/30',
    description: 'Official government portal, university, or primary issuer.',
  },
  T2: {
    tier: 'T2',
    label: 'Established',
    shortLabel: 'T2 · Established',
    icon: 'fact_check',
    dotClass: 'bg-cm-primary',
    textClass: 'text-cm-primary',
    borderClass: 'border-cm-primary/30',
    description: 'Established platform or major institution.',
  },
  T3: {
    tier: 'T3',
    label: 'Community',
    shortLabel: 'T3 · Community',
    icon: 'groups',
    dotClass: 'bg-warning',
    textClass: 'text-warning',
    borderClass: 'border-warning/30',
    description: 'Community-curated, creator playlist, or college portal.',
  },
  T4: {
    tier: 'T4',
    label: 'Unverified',
    shortLabel: 'T4 · Unverified',
    icon: 'help_outline',
    dotClass: 'bg-cm-muted',
    textClass: 'text-cm-muted',
    borderClass: 'border-cm-border',
    description: 'General web listing — verify details directly before acting.',
  },
};

export function getSourceTierMeta(tier: SourceTier): TierMeta {
  return TIER_META[tier];
}
