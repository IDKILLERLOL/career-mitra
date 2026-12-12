'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { useAuth } from '../../../context/AuthContext';
import { useCopy } from '../../_shared/i18n';
import { canAccessWorld, getAllowedCategories, getDefaultCategory } from '../../_shared/lifeStage';
import { evaluateDeadlineReminders } from '../../_shared/notifications';
import { Link, useSearchParams } from '../../_shared/router';
import { useLifeStage, useUserSignals } from '../../_shared/shellAdapter';
import type { Opportunity, OpportunityCategory } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Drawer } from '../../_shared/ui/Overlay';
import { Button, Card, Chip, EmptyState, Skeleton } from '../../_shared/ui/Primitives';
import { StageGate } from '../../_shared/ui/StageGate';
import { Magnetic } from '../../../components/Magnetic';
import { FinancialProductsPanel } from '../components/FinancialProductsPanel';
import { OpportunityCard } from '../components/OpportunityCard';
import { computeOpportunityMatch } from '../services/matchEngine';
import {
  discoverLiveOpportunities,
  getDiscoveredOpportunities,
  getPinnedIds,
  getSavedIds,
  togglePinOpportunity,
  toggleSaveOpportunity,
} from '../services/opportunityStore';

const CATEGORY_LABEL_KEY: Record<
  OpportunityCategory,
  'cat.scholarship' | 'cat.job' | 'cat.course' | 'cat.event' | 'cat.financial'
> = {
  scholarship: 'cat.scholarship',
  job: 'cat.job',
  course: 'cat.course',
  event: 'cat.event',
  financial: 'cat.financial',
};

export function OpportunitiesPage() {
  const { user, profile, showToast } = useAuth() as {
    user?: { uid?: string; displayName?: string | null; email?: string | null } | null;
    profile?: { displayName?: string | null } | null;
    showToast?: (msg: string, type?: string) => void;
  };
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [oppForm, setOppForm] = useState({
    title: '',
    type: 'Hackathon',
    city: 'Online',
    date: '',
    url: '',
    description: '',
  });

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.title.trim()) {
      setCreateError('Please enter a title for the opportunity.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      await addDoc(collection(db, 'events'), {
        title: oppForm.title.trim(),
        type: oppForm.type.trim() || 'Event',
        city: oppForm.city.trim() || 'Online',
        date: oppForm.date.trim() || 'TBD',
        url: oppForm.url.trim(),
        description: oppForm.description.trim(),
        organizerId: user?.uid || '',
        organizerName: profile?.displayName || user?.displayName || user?.email || 'Member',
        status: 'pending_verification',
        createdAt: new Date().toISOString(),
      });
      setOppForm({ title: '', type: 'Hackathon', city: 'Online', date: '', url: '', description: '' });
      setCreateOpen(false);
      showToast?.('Opportunity submitted for admin review.');
    } catch (err) {
      console.error('Failed to submit opportunity:', err);
      setCreateError('Could not submit opportunity. Please try again.');
    } finally {
      setCreating(false);
    }
  };
  const t = useCopy();
  const [stage] = useLifeStage();
  const { signals } = useUserSignals();
  const [searchParams, setSearchParams] = useSearchParams();

  const allowed = getAllowedCategories(stage);
  const defaultCat = getDefaultCategory(stage) ?? 'scholarship';
  const paramCat = searchParams.get('type') as OpportunityCategory | null;
  const activeCategory: OpportunityCategory =
    paramCat && allowed.includes(paramCat) ? paramCat : defaultCat;

  const [items, setItems] = useState<Opportunity[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'deadline' | 'newest'>('match');
  const [freeOnly, setFreeOnly] = useState(false);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [apiError, setApiError] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    void Promise.all([getDiscoveredOpportunities(), getSavedIds(), getPinnedIds()]).then(
      ([opps, saved, pins]) => {
        setItems(opps);
        setSavedIds(saved);
        setPinnedIds(pins);
        setInitialLoading(false);
        void evaluateDeadlineReminders(opps, saved, signals.notificationPrefs);
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const scored = useMemo(() => {
    return items
      .filter((o) => o.category === activeCategory)
      .filter((o) => (!freeOnly ? true : o.category === 'course' && (o.free || o.auditFree)))
      .filter((o) => (!remoteOnly ? true : Boolean(o.remote)))
      .filter((o) => {
        if (!query.trim()) return true;
        const q = query.trim().toLowerCase();
        return (
          o.title.toLowerCase().includes(q) ||
          o.org.toLowerCase().includes(q) ||
          o.summary.toLowerCase().includes(q) ||
          o.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .map((opp) => ({ opp, match: computeOpportunityMatch(opp, signals) }))
      .sort((a, b) => {
        if (sortBy === 'deadline') {
          const da = a.opp.deadline ? new Date(a.opp.deadline).getTime() : Infinity;
          const db = b.opp.deadline ? new Date(b.opp.deadline).getTime() : Infinity;
          return da - db;
        }
        if (sortBy === 'newest') {
          return b.opp.source.asOf.localeCompare(a.opp.source.asOf);
        }
        return Number(b.match.eligible) - Number(a.match.eligible) || b.match.score - a.match.score;
      });
  }, [items, activeCategory, freeOnly, remoteOnly, query, signals, sortBy]);

  if (!canAccessWorld(stage)) {
    return <StageGate />;
  }

  const handleCategoryChange = (cat: OpportunityCategory) => {
    setApiError(null);
    setSearchParams({ type: cat });
  };

  const handleLiveSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (activeCategory === 'financial') return;
    setSearching(true);
    setApiError(null);
    const res = await discoverLiveOpportunities({
      category: activeCategory,
      query: query.trim() || `${activeCategory} in India`,
      stage,
      city: signals.city,
      skills: signals.skills,
    });
    setSearching(false);
    if (!res.ok) {
      setApiError(res.error);
      return;
    }
    const all = await getDiscoveredOpportunities();
    setItems(all);
  };

  const eligibleCount = scored.filter((s) => s.match.eligible).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-cm-text">{t('opp.title')}</h1>
          <p className="font-body text-body-md text-cm-muted">{t('opp.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" size="md" onClick={() => setCreateOpen(true)}>
            <Icon name="add" size="sm" />
            <span>Create opportunity</span>
          </Button>
          <Link to="/opportunities/saved">
            <Button variant="secondary" size="md">
              <Icon name="bookmarks" size="sm" />
              <span>
                {t('opp.savedLink')} ({savedIds.length})
              </span>
            </Button>
          </Link>
          <Button variant="secondary" size="md" onClick={() => setFilterDrawerOpen(true)}>
            <Icon name="tune" size="sm" />
            <span>{t('opp.filters')}</span>
          </Button>
        </div>
      </div>

      {/* Stage Category Chips */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Opportunity categories">
        {allowed.map((cat) => (
          <Chip
            key={cat}
            selected={cat === activeCategory}
            onClick={() => handleCategoryChange(cat)}
          >
            {t(CATEGORY_LABEL_KEY[cat])}
          </Chip>
        ))}
      </div>

      {activeCategory === 'financial' ? (
        <FinancialProductsPanel />
      ) : (
        <>
          {/* Live Search Bar */}
          <form onSubmit={handleLiveSearch} className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[240px]">
              <Icon
                name="search"
                size="md"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-cm-muted"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search live ${t(CATEGORY_LABEL_KEY[activeCategory]).toLowerCase()} (e.g., NEET, React, Cloud, Hackathons)…`}
                className="w-full min-h-[46px] pl-10 pr-4 rounded-sm bg-cm-surface border border-cm-border text-cm-text font-body text-body-md"
              />
            </div>
            <Magnetic>
              <Button type="submit" size="lg" disabled={searching}>
                <Icon name="travel_explore" size="sm" />
                <span>{searching ? 'Searching live…' : 'Search live'}</span>
              </Button>
            </Magnetic>
          </form>

          {apiError && (
            <Card padding="md" className="border-warning/50 bg-warning/10 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 font-headline text-headline-sm text-cm-text">
                <Icon name="key" className="text-warning" />
                <span>
                  {apiError.code === 'MISSING_GEMINI_KEY'
                    ? 'Add GEMINI_API_KEY to .env for Live Grounded Discovery'
                    : 'Live Search Notice'}
                </span>
              </div>
              <p className="font-body text-body-md text-cm-muted">{apiError.message}</p>
            </Card>
          )}

          {/* Results Header + Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-label text-label-md text-cm-muted tabular-nums">
              {scored.length} {t(CATEGORY_LABEL_KEY[activeCategory]).toLowerCase()}
              {scored.length > 0 ? ` · ${eligibleCount} you qualify for` : ''}
            </p>
            <div className="flex items-center gap-2">
              <label className="font-label text-label-sm text-cm-muted" htmlFor="opp-sort">
                Sort:
              </label>
              <select
                id="opp-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="min-h-[38px] px-3 rounded-sm bg-cm-surface border border-cm-border text-cm-text font-label text-label-sm"
              >
                <option value="match">{t('opp.sort.match')}</option>
                <option value="deadline">{t('opp.sort.deadline')}</option>
                <option value="newest">{t('opp.sort.newest')}</option>
              </select>
            </div>
          </div>

          {initialLoading ? (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-44 w-full" />
              <Skeleton className="h-44 w-full" />
            </div>
          ) : scored.length === 0 ? (
            <EmptyState
              icon="travel_explore"
              title={t('opp.emptyTitle')}
              body={t('opp.emptyBody')}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button onClick={() => void handleLiveSearch()} disabled={searching}>
                    <Icon name="travel_explore" size="sm" />
                    <span>{searching ? 'Searching live…' : 'Search live opportunities'}</span>
                  </Button>
                  {(freeOnly || remoteOnly || query) && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setFreeOnly(false);
                        setRemoteOnly(false);
                        setQuery('');
                      }}
                    >
                      {t('opp.clearFilters')}
                    </Button>
                  )}
                </div>
              }
            />
          ) : (
            <div className="flex flex-col gap-4">
              {scored.map(({ opp, match }) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  match={match}
                  saved={savedIds.includes(opp.id)}
                  pinned={pinnedIds.includes(opp.id)}
                  onToggleSave={(o) => void toggleSaveOpportunity(o).then(setSavedIds)}
                  onTogglePin={(id) => void togglePinOpportunity(id).then(setPinnedIds)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Filter Drawer */}
      <Drawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title={t('opp.filters')}
        footer={
          <div className="flex justify-between gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setFreeOnly(false);
                setRemoteOnly(false);
              }}
            >
              {t('opp.clearFilters')}
            </Button>
            <Button onClick={() => setFilterDrawerOpen(false)}>Apply</Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <label className="flex items-center gap-3 p-3 rounded-md border border-cm-border bg-cm-surface-2 cursor-pointer">
            <input
              type="checkbox"
              checked={remoteOnly}
              onChange={(e) => setRemoteOnly(e.target.checked)}
              className="w-4 h-4 accent-cm-primary"
            />
            <span className="font-label text-label-md text-cm-text">Remote / Pan-India only</span>
          </label>
          {activeCategory === 'course' && (
            <label className="flex items-center gap-3 p-3 rounded-md border border-cm-border bg-cm-surface-2 cursor-pointer">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => setFreeOnly(e.target.checked)}
                className="w-4 h-4 accent-cm-primary"
              />
              <span className="font-label text-label-md text-cm-text">Free / Free-Audit courses first</span>
            </label>
          )}
        </div>
      </Drawer>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create opportunity"
        >
          <div className="w-full max-w-lg rounded-md border border-cm-border bg-cm-surface p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-headline text-headline-sm font-bold text-cm-text">
                Submit an opportunity
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-cm-muted hover:text-cm-text px-2 py-1"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateOpportunity} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-muted">Title *</span>
                <input
                  type="text"
                  required
                  value={oppForm.title}
                  onChange={(e) => setOppForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Smart India Hackathon 2026"
                  className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-cm-muted">Type</span>
                  <select
                    value={oppForm.type}
                    onChange={(e) => setOppForm((f) => ({ ...f, type: e.target.value }))}
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  >
                    <option value="Hackathon">Hackathon</option>
                    <option value="Scholarship">Scholarship</option>
                    <option value="Internship">Internship</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Competition">Competition</option>
                    <option value="Event">Event</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-cm-muted">City / Mode</span>
                  <input
                    type="text"
                    value={oppForm.city}
                    onChange={(e) => setOppForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="Online or City"
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-cm-muted">Date / Deadline</span>
                  <input
                    type="date"
                    value={oppForm.date}
                    onChange={(e) => setOppForm((f) => ({ ...f, date: e.target.value }))}
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-cm-muted">Link / URL</span>
                  <input
                    type="url"
                    value={oppForm.url}
                    onChange={(e) => setOppForm((f) => ({ ...f, url: e.target.value }))}
                    placeholder="https://…"
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-muted">Description</span>
                <textarea
                  rows={3}
                  value={oppForm.description}
                  onChange={(e) => setOppForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Eligibility, prizes, or key details…"
                  className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
              {createError && (
                <p className="font-body text-body-sm text-cm-error">{createError}</p>
              )}
              <div className="flex justify-end gap-2 mt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" disabled={creating}>
                  {creating ? 'Submitting…' : 'Submit for review'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
