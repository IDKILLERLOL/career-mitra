'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useCopy } from '../../_shared/i18n';
import { canAccessWorld } from '../../_shared/lifeStage';
import { useLifeStage, useUserSignals } from '../../_shared/shellAdapter';
import type { LinkedInConnection, Person, Platform } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Badge, Button, Card, Chip, EmptyState } from '../../_shared/ui/Primitives';
import { StageGate } from '../../_shared/ui/StageGate';
import { Magnetic } from '../../../components/Magnetic';
import { discoverGitHubDevelopers } from '../adapters/githubAdapter';
import { discoverLivePeople, signInWithProvider } from '../adapters/oauthAndPeopleAdapter';
import { NetworkSubnav } from '../components/NetworkSubnav';
import { PersonCard } from '../components/PersonCard';
import { parseIntent, scorePersonMatch } from '../engines/intentEngine';
import {
  connectWithPerson,
  getConnectedIds,
  getDiscoveredPeople,
  getOAuthConnection,
  getPinnedPersonIds,
  mergeDiscoveredPeople,
  saveOAuthConnection,
  togglePinPerson,
} from '../services/networkStore';

const PLATFORM_CHIPS: { id: Platform | 'all'; label: string }[] = [
  { id: 'all', label: 'All Platforms' },
  { id: 'github', label: 'GitHub' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'twitter', label: 'Twitter / X' },
  { id: 'devfolio', label: 'Devfolio' },
  { id: 'unstop', label: 'Unstop' },
  { id: 'career-mitra', label: 'Career Mitra' },
];

const INTENT_EXAMPLES = [
  'I want to learn ML',
  "I'm building a fintech app",
  'I want to break into product management',
];

type SafetyBridge = {
  getBlockedIds?: () => string[];
  loadBlockedIds?: () => Promise<string[]>;
  blockPerson?: (targetId: string, targetName: string) => Promise<boolean>;
  reportPerson?: (payload: {
    targetId: string;
    targetName: string;
    reason: string;
    details: string;
  }) => Promise<boolean>;
};

function safetyBridge(): SafetyBridge {
  if (typeof window === 'undefined') return {};
  return ((window as unknown as { __cm?: SafetyBridge }).__cm ?? {}) as SafetyBridge;
}

export function NetworkPage() {
  const t = useCopy();
  const [stage] = useLifeStage();
  const { signals } = useUserSignals();
  const [blockedIds, setBlockedIds] = useState<string[]>([]);

  const [people, setPeople] = useState<Person[]>([]);
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [oauthConn, setOAuthConn] = useState<LinkedInConnection | null>(null);
  const [oauthError, setOAuthError] = useState<string | null>(null);

  const [intentText, setIntentText] = useState('');
  const [platformFilter, setPlatformFilter] = useState<Platform | 'all'>('all');
  const [loadingSource, setLoadingSource] = useState<'github' | 'web' | null>(null);
  const [apiNotice, setApiNotice] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    void Promise.all([
      getDiscoveredPeople(),
      getConnectedIds(),
      getPinnedPersonIds(),
      getOAuthConnection(),
    ]).then(([p, conn, pins, oauth]) => {
      setPeople(p);
      setConnectedIds(conn);
      setPinnedIds(pins);
      setOAuthConn(oauth);
      void (safetyBridge().loadBlockedIds?.() ?? Promise.resolve([])).then((ids) =>
        setBlockedIds(ids),
      );
    });
  }, []);

  const parsedIntent = useMemo(() => (intentText.trim() ? parseIntent(intentText) : undefined), [intentText]);

  const hiddenIds = useMemo(() => new Set<string>(blockedIds), [blockedIds]);

  const ranked = useMemo(() => {
    return people
      .filter((p) => !hiddenIds.has(p.id))
      .filter((p) =>
        platformFilter === 'all' ? true : p.platforms.some((pl) => pl.platform === platformFilter),
      )
      .map((person) => ({
        person,
        match: scorePersonMatch(person, signals, parsedIntent),
      }))
      .sort((a, b) => b.match.score - a.match.score);
  }, [people, platformFilter, signals, parsedIntent, hiddenIds]);

  const handleBlock = async (person: Person) => {
    const ok = await safetyBridge().blockPerson?.(person.id, person.name);
    if (ok) setBlockedIds((prev) => Array.from(new Set([...prev, person.id])));
  };

  const handleReport = async (
    person: Person,
    payload: { reason: string; details: string },
  ) => {
    await safetyBridge().reportPerson?.({
      targetId: person.id,
      targetName: person.name,
      reason: payload.reason,
      details: payload.details,
    });
  };

  if (!canAccessWorld(stage)) {
    return <StageGate />;
  }

  const handleGitHubSearch = async (queryOverride?: string) => {
    setLoadingSource('github');
    setApiNotice(null);
    const q = (queryOverride ?? intentText).trim() || signals.skills[0] || 'react';
    const res = await discoverGitHubDevelopers({ query: q, city: signals.city });
    setLoadingSource(null);
    if (!res.ok) {
      setApiNotice({ code: 'GITHUB_ERROR', message: res.message });
      return;
    }
    const merged = await mergeDiscoveredPeople(res.people);
    setPeople(merged);
  };

  const handleWebPeopleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = intentText.trim();
    if (!q) return;
    setLoadingSource('web');
    setApiNotice(null);
    const res = await discoverLivePeople({
      intent: q,
      city: signals.city,
      skills: signals.skills,
    });
    setLoadingSource(null);
    if (!res.ok) {
      setApiNotice(res.error);
      return;
    }
    const merged = await mergeDiscoveredPeople(res.people);
    setPeople(merged);
  };

  const handleOAuth = async (provider: 'linkedin' | 'github' | 'google') => {
    setOAuthError(null);
    const res = await signInWithProvider(provider);
    if (!res.ok) {
      setOAuthError(res.message);
      return;
    }
    const conn: LinkedInConnection = {
      connected: true,
      mode: 'oauth',
      connectedAt: new Date().toISOString().slice(0, 10),
      profileName: res.user.displayName || res.user.email || 'Signed-in User',
      headline: `Connected via ${provider}`,
    };
    await saveOAuthConnection(conn);
    setOAuthConn(conn);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-cm-text">{t('net.title')}</h1>
        <p className="font-body text-body-md text-cm-muted">{t('net.subtitle')}</p>
      </div>

      <NetworkSubnav />

      {/* Real Firebase OAuth Card */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-headline-sm text-cm-text">
              Connect Account — for signal, not contacts
            </h2>
            {oauthConn?.connected && <Badge tone="success">Connected: {oauthConn.profileName}</Badge>}
          </div>
          <p className="font-body text-body-md text-cm-muted mt-0.5">
            Sign in with Firebase OAuth (LinkedIn, GitHub, or Google). We never import your contact list.
          </p>
          {oauthError && <p className="font-label text-label-sm text-warning mt-1">{oauthError}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void handleOAuth('linkedin')}>
            LinkedIn OAuth
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleOAuth('github')}>
            GitHub OAuth
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleOAuth('google')}>
            Google OAuth
          </Button>
        </div>
      </Card>

      {/* Intent Search + Live GitHub & Web Grounded Discovery */}
      <Card padding="md" className="flex flex-col gap-3">
        <form onSubmit={handleWebPeopleSearch} className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Icon
              name="psychology"
              size="md"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-cm-muted"
            />
            <input
              type="text"
              value={intentText}
              onChange={(e) => setIntentText(e.target.value)}
              placeholder={t('net.intentPlaceholder')}
              className="w-full min-h-[46px] pl-10 pr-4 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={loadingSource !== null}
            onClick={() => void handleGitHubSearch()}
          >
            <Icon name="code" size="sm" />
            <span>{loadingSource === 'github' ? 'Searching GitHub…' : 'Discover on GitHub'}</span>
          </Button>
          <Magnetic>
            <Button type="submit" size="lg" disabled={loadingSource !== null || !intentText.trim()}>
              <Icon name="travel_explore" size="sm" />
              <span>{loadingSource === 'web' ? 'Searching Web…' : 'Search Public Profiles'}</span>
            </Button>
          </Magnetic>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label text-label-sm text-cm-muted">Try:</span>
          {INTENT_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setIntentText(ex)}
              className="cm-focus-ring px-3 py-1 rounded-full bg-cm-surface-2 border border-cm-border hover:border-cm-primary font-label text-label-sm text-cm-text"
            >
              {ex}
            </button>
          ))}
        </div>
      </Card>

      {apiNotice && (
        <Card padding="md" className="border-warning/50 bg-warning/10 flex flex-col gap-1">
          <p className="font-headline text-headline-sm text-cm-text">
            {apiNotice.code === 'MISSING_GEMINI_KEY'
              ? 'Add GEMINI_API_KEY to .env for Public Web People Search'
              : 'Discovery Notice'}
          </p>
          <p className="font-body text-body-md text-cm-muted">
            {apiNotice.message}{' '}
            {apiNotice.code === 'MISSING_GEMINI_KEY' &&
              'GitHub developer discovery works immediately without GEMINI_API_KEY.'}
          </p>
        </Card>
      )}

      {/* Platform Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {PLATFORM_CHIPS.map((c) => (
          <Chip
            key={c.id}
            selected={platformFilter === c.id}
            onClick={() => setPlatformFilter(c.id)}
          >
            {c.label}
          </Chip>
        ))}
      </div>

      {ranked.length === 0 ? (
        <EmptyState
          icon="group_add"
          title="No people discovered yet"
          body="Discover real developers on GitHub by skill or location, or search public profiles by intent."
          action={
            <Button onClick={() => void handleGitHubSearch('react')} disabled={loadingSource !== null}>
              <Icon name="code" size="sm" />
              <span>Discover developers on GitHub</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ranked.map(({ person, match }) => (
            <PersonCard
              key={person.id}
              person={person}
              match={match}
              connected={connectedIds.includes(person.id)}
              pinned={pinnedIds.includes(person.id)}
              onConnect={(p) =>
                void connectWithPerson(p).then((res) => setConnectedIds(res.connectedIds))
              }
              onPin={(id) => void togglePinPerson(id).then(setPinnedIds)}
              onBlock={(p) => void handleBlock(p)}
              onReport={(p, payload) => handleReport(p, payload)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
