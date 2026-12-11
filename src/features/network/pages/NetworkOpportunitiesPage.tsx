'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCopy } from '../../_shared/i18n';
import { Link } from '../../_shared/router';
import type { Opportunity, Person } from '../../_shared/types';
import { Badge, Button, Card, EmptyState } from '../../_shared/ui/Primitives';
import { WorldTabs } from '../../_shared/ui/WorldTabs';
import { getDiscoveredOpportunities } from '../../opportunities/services/opportunityStore';
import { NetworkSubnav } from '../components/NetworkSubnav';
import { getConnectedIds, getDiscoveredPeople } from '../services/networkStore';

export function NetworkOpportunitiesPage() {
  const t = useCopy();
  const [people, setPeople] = useState<Person[]>([]);
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [opps, setOpps] = useState<Opportunity[]>([]);

  useEffect(() => {
    void Promise.all([
      getDiscoveredPeople(),
      getConnectedIds(),
      getDiscoveredOpportunities(),
    ]).then(([p, c, o]) => {
      setPeople(p);
      setConnectedIds(c);
      setOpps(o);
    });
  }, []);

  const connections = useMemo(
    () => people.filter((p) => connectedIds.includes(p.id)),
    [people, connectedIds],
  );

  const bridged = useMemo(() => {
    if (connections.length === 0 || opps.length === 0) return [];
    const results: Array<{ opp: Opportunity; via: Person; reason: string }> = [];
    for (const opp of opps) {
      for (const person of connections) {
        const sameCompany =
          person.company &&
          opp.org.toLowerCase().includes(person.company.toLowerCase());
        const sharedSkill = person.skills.some((s) =>
          opp.tags.some((tag) => tag.toLowerCase().includes(s.toLowerCase())),
        );
        if (sameCompany || sharedSkill) {
          results.push({
            opp,
            via: person,
            reason: sameCompany
              ? `${person.name} works at ${person.company}`
              : `${person.name} shares skills relevant to this ${opp.category}`,
          });
          break;
        }
      }
    }
    return results;
  }, [connections, opps]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-cm-text">{t('net.sub.networkOpps')}</h1>
        <p className="font-body text-body-md text-cm-muted">
          Live opportunities from Feature 4 matched to your real network connections.
        </p>
      </div>

      <WorldTabs />
      <NetworkSubnav />

      {bridged.length === 0 ? (
        <EmptyState
          icon="hub"
          title="No network-linked opportunities yet"
          body="Connect with people on Discover and search live opportunities in World to see where your network overlaps."
          action={
            <div className="flex flex-wrap gap-2 justify-center">
              <Link to="/world/people">
                <Button>Discover People</Button>
              </Link>
              <Link to="/world/opportunities">
                <Button variant="secondary">Search Opportunities</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {bridged.map(({ opp, via, reason }) => (
            <Card key={opp.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <Badge tone="primary">{reason}</Badge>
                <h2 className="font-headline text-headline-md text-cm-text mt-2">{opp.title}</h2>
                <p className="font-label text-label-md text-cm-muted">
                  {opp.org} · Via {via.name}
                </p>
              </div>
              <Link to={`/world/opportunities/${opp.id}`}>
                <Button>Open Opportunity</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
