'use client';

import { useEffect, useState } from 'react';
import { Link } from '../../_shared/router';
import type { ApplicationStatus, Opportunity, SavedApplication } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Badge, Button, Card, EmptyState } from '../../_shared/ui/Primitives';
import {
  getApplications,
  getDiscoveredOpportunities,
  getSavedIds,
  upsertApplication,
} from '../services/opportunityStore';

const STATUS_COLUMNS: { status: ApplicationStatus; label: string }[] = [
  { status: 'saved', label: 'Saved' },
  { status: 'in-progress', label: 'In Progress' },
  { status: 'applied', label: 'Applied' },
  { status: 'closed', label: 'Closed' },
];

export function SavedTrackerPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [apps, setApps] = useState<Record<string, SavedApplication>>({});

  useEffect(() => {
    void Promise.all([getDiscoveredOpportunities(), getSavedIds(), getApplications()]).then(
      ([opps, saved, appMap]) => {
        setOpportunities(opps);
        setSavedIds(saved);
        setApps(appMap);
      },
    );
  }, []);

  const tracked = opportunities.filter((o) => savedIds.includes(o.id) || Boolean(apps[o.id]));

  const handleStatusChange = async (oppId: string, status: ApplicationStatus) => {
    const updated = await upsertApplication(oppId, status);
    setApps({ ...updated });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/world/opportunities"
            className="cm-focus-ring inline-flex items-center gap-1.5 font-label text-label-md text-cm-muted hover:text-cm-text mb-1"
          >
            <Icon name="arrow_back" size="sm" />
            <span>Back to Opportunities</span>
          </Link>
          <h1 className="font-headline text-headline-lg text-cm-text">Saved & Applied Tracker</h1>
        </div>
      </div>

      {tracked.length === 0 ? (
        <EmptyState
          icon="bookmarks"
          title="No saved or applied opportunities yet"
          body="Save opportunities from live search or submit an application with your profile to track progress here."
          action={
            <Link to="/world/opportunities">
              <Button>Search live opportunities</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {STATUS_COLUMNS.map((col) => {
            const colItems = tracked.filter(
              (o) => (apps[o.id]?.status ?? 'saved') === col.status,
            );
            return (
              <div key={col.status} className="flex flex-col gap-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-headline text-headline-sm text-cm-text">{col.label}</h2>
                  <Badge>{colItems.length}</Badge>
                </div>
                {colItems.length === 0 ? (
                  <Card padding="sm" className="bg-cm-surface-2/50 text-center text-body-md text-cm-muted">
                    Empty
                  </Card>
                ) : (
                  colItems.map((opp) => (
                    <Card key={opp.id} padding="md" className="flex flex-col gap-2">
                      <Link
                        to={`/world/opportunities/${opp.id}`}
                        className="font-headline text-headline-sm text-cm-text hover:text-cm-primary"
                      >
                        {opp.title}
                      </Link>
                      <p className="font-label text-label-sm text-cm-muted">{opp.org}</p>
                      <select
                        aria-label={`Status for ${opp.title}`}
                        value={apps[opp.id]?.status ?? 'saved'}
                        onChange={(e) =>
                          void handleStatusChange(opp.id, e.target.value as ApplicationStatus)
                        }
                        className="min-h-[36px] px-2 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-label text-label-sm"
                      >
                        {STATUS_COLUMNS.map((opt) => (
                          <option key={opt.status} value={opt.status}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </Card>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
