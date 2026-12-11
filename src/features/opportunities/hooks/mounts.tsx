'use client';

import { useEffect, useState } from 'react';
import { localActivityLog, subscribeWorldEvents } from '../../_shared/events';
import { Link } from '../../_shared/router';
import { getAddedSkills, useUserSignals } from '../../_shared/shellAdapter';
import type { Opportunity, WorldActivityEntry } from '../../_shared/types';
import { Card } from '../../_shared/ui/Primitives';
import { FinancialProductsPanel } from '../components/FinancialProductsPanel';
import { getDiscoveredOpportunities, getPinnedIds } from '../services/opportunityStore';

export function OpportunitiesFoundStat() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    void getDiscoveredOpportunities().then((items) => setCount(items.length));
    return subscribeWorldEvents(() => {
      void getDiscoveredOpportunities().then((items) => setCount(items.length));
    });
  }, []);

  return (
    <Card padding="md" className="flex flex-col gap-1">
      <span className="font-label text-label-sm text-cm-muted">Opportunities discovered</span>
      <span className="font-headline text-headline-lg text-cm-text tabular-nums">{count}</span>
    </Card>
  );
}

export function PinnedOpportunitiesRail() {
  const [pinned, setPinned] = useState<Opportunity[]>([]);

  useEffect(() => {
    const load = async () => {
      const [all, pinIds] = await Promise.all([getDiscoveredOpportunities(), getPinnedIds()]);
      setPinned(all.filter((o) => pinIds.includes(o.id)));
    };
    void load();
    return subscribeWorldEvents(() => void load());
  }, []);

  if (pinned.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-headline text-headline-sm text-cm-text">Pinned Opportunities</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {pinned.map((opp) => (
          <Card key={opp.id} padding="md">
            <Link
              to={`/world/opportunities/${opp.id}`}
              className="font-headline text-headline-sm text-cm-text hover:text-cm-primary"
            >
              {opp.title}
            </Link>
            <p className="font-label text-label-sm text-cm-muted mt-1">{opp.org}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function OpportunityActivityList() {
  const [entries, setEntries] = useState<WorldActivityEntry[]>([]);

  useEffect(() => {
    const load = () => void localActivityLog.list().then(setEntries);
    load();
    return subscribeWorldEvents((e) => {
      if (e.type === 'activity') load();
    });
  }, []);

  if (entries.length === 0) return null;

  return (
    <Card padding="md" className="flex flex-col gap-2">
      <h3 className="font-headline text-headline-sm text-cm-text">Recent World Activity</h3>
      <ul className="divide-y divide-cm-border">
        {entries.slice(0, 5).map((entry) => (
          <li key={entry.id} className="py-2 font-body text-body-md text-cm-text">
            {entry.text}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function useSkillsAutoFill(): string[] {
  const { signals } = useUserSignals();
  const [added, setAdded] = useState<string[]>([]);

  useEffect(() => {
    void getAddedSkills().then(setAdded);
    return subscribeWorldEvents((e) => {
      if (e.type === 'skills:add') {
        void getAddedSkills().then(setAdded);
      }
    });
  }, []);

  return Array.from(new Set([...signals.skills, ...added]));
}

export { FinancialProductsPanel };
