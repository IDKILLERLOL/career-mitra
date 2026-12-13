'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useCopy } from '../../_shared/i18n';
import { canAccessWorld, getAllowedCategories } from '../../_shared/lifeStage';
import { evaluateDeadlineReminders } from '../../_shared/notifications';
import { Link, useSearchParams } from '../../_shared/router';
import { useLifeStage, useUserSignals } from '../../_shared/shellAdapter';
import type {
  CourseOpportunity,
  JobOpportunity,
  Opportunity,
  OpportunityCategory,
  Scholarship,
} from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Drawer } from '../../_shared/ui/Overlay';
import { Button, Card, Chip, EmptyState, Skeleton } from '../../_shared/ui/Primitives';
import { StageGate } from '../../_shared/ui/StageGate';
import { Magnetic } from '../../../components/Magnetic';
import { FinancialProductsPanel } from '../components/FinancialProductsPanel';
import { OpportunityCard } from '../components/OpportunityCard';
import { computeOpportunityMatch } from '../services/matchEngine';
import {
  createOpportunityRecord,
  getPinnedIds,
  getSavedIds,
  loadAllOpportunities,
  togglePinOpportunity,
  toggleSaveOpportunity,
} from '../services/opportunityStore';

type FilterCategory = 'all' | OpportunityCategory;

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

function matchesSearchQuery(o: Opportunity, q: string): boolean {
  if (!q) return true;
  const extra: string[] = [
    o.title,
    o.org,
    o.summary,
    o.category,
    o.domain,
    o.city ?? '',
    o.eligibilitySummary ?? '',
    ...o.tags,
  ];
  if (o.category === 'job') {
    const job = o as JobOpportunity;
    extra.push(job.role, ...(job.requiredSkills ?? []), ...(job.niceToHave ?? []));
  } else if (o.category === 'scholarship') {
    const sch = o as Scholarship;
    extra.push(sch.award, sch.educationLevel, ...(sch.field ?? []), ...(sch.eligibilityNotes ?? []));
  } else if (o.category === 'course') {
    const crs = o as CourseOpportunity;
    extra.push(crs.provider, ...(crs.skillsTaught ?? []));
  }
  return extra.some((field) => field.toLowerCase().includes(q));
}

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
    type: 'Scholarship',
    org: '',
    city: 'Online',
    date: '',
    url: '',
    eligibility: '',
    description: '',
  });

  const t = useCopy();
  const [stage] = useLifeStage();
  const { signals } = useUserSignals();
  const [searchParams, setSearchParams] = useSearchParams();

  const allowed = getAllowedCategories(stage);
  const paramCat = searchParams.get('type') as FilterCategory | null;
  const activeCategory: FilterCategory =
    paramCat && (paramCat === 'all' || allowed.includes(paramCat)) ? paramCat : 'all';

  const [items, setItems] = useState<Opportunity[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'deadline' | 'newest'>('match');
  const [oppPage, setOppPage] = useState(1);
  const OPPS_PER_PAGE = 16;
  const [freeOnly, setFreeOnly] = useState(false);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [permissionError, setPermissionError] = useState(false);

  const refreshOpportunities = useCallback(async () => {
    const [oppResult, saved, pins] = await Promise.all([
      loadAllOpportunities(),
      getSavedIds(),
      getPinnedIds(),
    ]);
    setItems(oppResult.items);
    setPermissionError(oppResult.permissionError);
    setSavedIds(saved);
    setPinnedIds(pins);
    setInitialLoading(false);
    void evaluateDeadlineReminders(oppResult.items, saved, signals.notificationPrefs);
  }, [signals.notificationPrefs]);

  useEffect(() => {
    void refreshOpportunities();
  }, [refreshOpportunities, stage, user?.uid]);

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.title.trim()) {
      setCreateError('Please enter a title for the opportunity.');
      return;
    }
    if (!user?.uid) {
      setCreateError('Please sign in to submit an opportunity.');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createOpportunityRecord(
        {
          title: oppForm.title,
          type: oppForm.type,
          org: oppForm.org,
          city: oppForm.city,
          date: oppForm.date,
          url: oppForm.url,
          eligibility: oppForm.eligibility,
          description: oppForm.description,
        },
        {
          uid: user.uid,
          displayName: profile?.displayName || user?.displayName || user?.email || 'Member',
        },
      );
      setItems((prev) => [created, ...prev.filter((i) => i.id !== created.id)]);
      setOppForm({
        title: '',
        type: 'Scholarship',
        org: '',
        city: 'Online',
        date: '',
        url: '',
        eligibility: '',
        description: '',
      });
      setCreateOpen(false);
      showToast?.('Opportunity created and added to your feed.');
    } catch (err) {
      console.error('Failed to submit opportunity:', err);
      setCreateError('Could not submit opportunity. Please check your connection and try again.');
    } finally {
      setCreating(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    for (const cat of allowed) counts[cat] = 0;
    for (const item of items) {
      if (item.category !== 'financial') {
        counts.all += 1;
      }
      if (item.category in counts) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [items, allowed]);

  const scored = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((o) =>
        activeCategory === 'all' ? o.category !== 'financial' : o.category === activeCategory,
      )
      .filter((o) => (!freeOnly ? true : o.category === 'course' && (o.free || o.auditFree)))
      .filter((o) => (!remoteOnly ? true : Boolean(o.remote)))
      .filter((o) => matchesSearchQuery(o, q))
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
        return (
          (b.match.sharedTags?.length ?? 0) - (a.match.sharedTags?.length ?? 0) ||
          Number(b.match.eligible) - Number(a.match.eligible) ||
          b.match.score - a.match.score
        );
      });
  }, [items, activeCategory, freeOnly, remoteOnly, query, signals, sortBy]);

  if (!canAccessWorld(stage)) {
    return <StageGate />;
  }

  const handleCategoryChange = (cat: FilterCategory) => {
    if (cat === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ type: cat });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery((q) => q.trim());
  };

  const eligibleCount = scored.filter((s) => s.match.eligible).length;
  const activeCategoryLabel =
    activeCategory === 'all' ? 'opportunities' : t(CATEGORY_LABEL_KEY[activeCategory]).toLowerCase();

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
                Saved ({savedIds.length})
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
        <Chip selected={activeCategory === 'all'} onClick={() => handleCategoryChange('all')}>
          All ({categoryCounts.all ?? 0})
        </Chip>
        {allowed.map((cat) => (
          <Chip
            key={cat}
            selected={cat === activeCategory}
            onClick={() => handleCategoryChange(cat)}
          >
            {t(CATEGORY_LABEL_KEY[cat])}
            {cat !== 'financial' ? ` (${categoryCounts[cat] ?? 0})` : ''}
          </Chip>
        ))}
      </div>

      {activeCategory === 'financial' ? (
        <FinancialProductsPanel />
      ) : (
        <>
          {/* Local Search Bar (no API calls) */}
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2">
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
                placeholder={`Search ${activeCategoryLabel} by title, skill, city, or eligibility…`}
                className="w-full min-h-[46px] pl-10 pr-4 rounded-sm bg-cm-surface border border-cm-border text-cm-text font-body text-body-md"
              />
            </div>
            <Magnetic>
              <Button type="submit" size="lg">
                <Icon name="search" size="sm" />
                <span>Search</span>
              </Button>
            </Magnetic>
          </form>

          {permissionError && (
            <Card padding="md" className="border-warning/50 bg-warning/10 flex flex-col gap-1.5">
              <div className="flex items-center gap-2 font-headline text-headline-sm text-cm-text">
                <Icon name="lock" className="text-warning" />
                <span>Firestore opportunities rules need deployment</span>
              </div>
              <p className="font-body text-body-md text-cm-muted">
                Run <code className="font-mono">firebase deploy --only firestore:rules</code> so records in the <code className="font-mono">opportunities</code> collection can be read by signed-in users.
              </p>
            </Card>
          )}

          {/* Results Header + Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-label text-label-md text-cm-muted tabular-nums">
              {scored.length} {activeCategoryLabel}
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
              title={query || freeOnly || remoteOnly ? 'No matching opportunities found' : t('opp.emptyTitle')}
              body={
                query || freeOnly || remoteOnly
                  ? 'Try adjusting your search keywords, category chip, or filters.'
                  : 'No opportunities are currently loaded in this category. Check All categories or submit a new opportunity.'
              }
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {activeCategory !== 'all' && (
                    <Button onClick={() => handleCategoryChange('all')}>
                      Show all categories
                    </Button>
                  )}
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
            <>
              <div className="flex flex-col gap-4">
                {scored
                  .slice((oppPage - 1) * OPPS_PER_PAGE, oppPage * OPPS_PER_PAGE)
                  .map(({ opp, match }) => (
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
              {scored.length > OPPS_PER_PAGE && (
                <div className="flex items-center justify-between gap-4 pt-4 mt-4 border-t cm-border">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={oppPage <= 1}
                    onClick={() => setOppPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <span className="font-body text-body-sm cm-muted">
                    Page {oppPage} of {Math.ceil(scored.length / OPPS_PER_PAGE)} ({scored.length} opportunities)
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={oppPage >= Math.ceil(scored.length / OPPS_PER_PAGE)}
                    onClick={() => setOppPage((p) => Math.min(Math.ceil(scored.length / OPPS_PER_PAGE), p + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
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
          {(activeCategory === 'course' || activeCategory === 'all') && (
            <label className="flex items-center gap-3 p-3 rounded-md border border-cm-border bg-cm-surface-2 cursor-pointer">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => setFreeOnly(e.target.checked)}
                className="w-4 h-4 accent-cm-primary"
              />
              <span className="font-label text-label-md text-cm-text">Free / Free-Audit courses only</span>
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
          <div className="w-full max-w-lg rounded-md border border-cm-border bg-cm-surface p-6 shadow-xl max-h-[90vh] overflow-y-auto">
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
                  <span className="font-label text-label-sm text-cm-muted">Category / Type</span>
                  <select
                    value={oppForm.type}
                    onChange={(e) => setOppForm((f) => ({ ...f, type: e.target.value }))}
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  >
                    <option value="Scholarship">Scholarship</option>
                    <option value="Internship">Internship</option>
                    <option value="Job">Job</option>
                    <option value="Course">Course</option>
                    <option value="Hackathon">Hackathon</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Competition">Competition</option>
                    <option value="Event">Event</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-cm-muted">Organization</span>
                  <input
                    type="text"
                    value={oppForm.org}
                    onChange={(e) => setOppForm((f) => ({ ...f, org: e.target.value }))}
                    placeholder="e.g. AICTE / Devfolio"
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-cm-muted">Date / Deadline</span>
                  <input
                    type="date"
                    value={oppForm.date}
                    onChange={(e) => setOppForm((f) => ({ ...f, date: e.target.value }))}
                    className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-muted">Official URL</span>
                <input
                  type="url"
                  value={oppForm.url}
                  onChange={(e) => setOppForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://…"
                  className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-muted">Eligibility</span>
                <input
                  type="text"
                  value={oppForm.eligibility}
                  onChange={(e) => setOppForm((f) => ({ ...f, eligibility: e.target.value }))}
                  placeholder="e.g. Undergraduate B.Tech students, family income < 8 LPA"
                  className="px-3 py-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-cm-muted">Description</span>
                <textarea
                  rows={3}
                  value={oppForm.description}
                  onChange={(e) => setOppForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Key details, benefits, or prizes…"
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
