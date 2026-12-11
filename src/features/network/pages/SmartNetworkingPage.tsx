'use client';

import { useEffect, useMemo, useState } from 'react';
import { useCopy } from '../../_shared/i18n';
import { Link } from '../../_shared/router';
import { useUserSignals } from '../../_shared/shellAdapter';
import type { ConnectionEdge, Person } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Badge, Button, Card, EmptyState } from '../../_shared/ui/Primitives';
import { WorldTabs } from '../../_shared/ui/WorldTabs';
import { NetworkSubnav } from '../components/NetworkSubnav';
import {
  findShortestPath,
  findWarmIntros,
  findWeakTies,
  findWhoCanHelp,
} from '../engines/smartEngines';
import { getConnectionEdges, getDiscoveredPeople } from '../services/networkStore';

export function SmartNetworkingPage() {
  const t = useCopy();
  const { signals } = useUserSignals();
  const [people, setPeople] = useState<Person[]>([]);
  const [edges, setEdges] = useState<ConnectionEdge[]>([]);

  const [helpTopic, setHelpTopic] = useState('React');
  const [targetCompany, setTargetCompany] = useState('');
  const [pathTarget, setPathTarget] = useState('');

  useEffect(() => {
    void Promise.all([getDiscoveredPeople(), getConnectionEdges()]).then(([p, e]) => {
      setPeople(p);
      setEdges(e);
    });
  }, []);

  const whoCanHelp = useMemo(
    () => (people.length > 0 ? findWhoCanHelp(people, signals, helpTopic) : []),
    [people, signals, helpTopic],
  );
  const warmIntros = useMemo(
    () => findWarmIntros(people, edges, targetCompany),
    [people, edges, targetCompany],
  );
  const weakTies = useMemo(() => findWeakTies(people, edges), [people, edges]);
  const pathResult = useMemo(
    () => findShortestPath(people, edges, pathTarget),
    [people, edges, pathTarget],
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-headline text-headline-lg text-cm-text">{t('net.sub.smart')}</h1>
        <p className="font-body text-body-md text-cm-muted">
          Four deterministic engines operating strictly on your discovered people and real connections.
        </p>
      </div>

      <WorldTabs />
      <NetworkSubnav />

      {people.length === 0 ? (
        <EmptyState
          icon="hub"
          title="Discover people first to run Smart Networking"
          body="Search GitHub developers or public profiles, then connect with people to unlock Warm Intros, Weak Ties, and Path Finder."
          action={
            <Link to="/world/people">
              <Button>Go to Discover People</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Who can help me with X? */}
          <Card className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-cm-text">Who can help me with…</h2>
            <input
              type="text"
              value={helpTopic}
              onChange={(e) => setHelpTopic(e.target.value)}
              placeholder="Topic or skill (e.g., Kubernetes, ML, NEET)"
              className="min-h-[42px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
            <ul className="divide-y divide-cm-border">
              {whoCanHelp.slice(0, 4).map(({ person, score, reason }) => (
                <li key={person.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-cm-text">{person.name}</p>
                    <p className="font-body text-body-md text-cm-muted">{reason}</p>
                  </div>
                  <Badge tone="primary">{score}%</Badge>
                </li>
              ))}
            </ul>
          </Card>

          {/* 2. BFS Path Finder */}
          <Card className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-cm-text">
              Path Finder (≤4-hop BFS)
            </h2>
            <input
              type="text"
              value={pathTarget}
              onChange={(e) => setPathTarget(e.target.value)}
              placeholder="Enter person name or company…"
              className="min-h-[42px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
            {pathResult ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {pathResult.explanation.map((step, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5">
                      <Badge tone={idx === pathResult.explanation.length - 1 ? 'success' : 'neutral'}>
                        {step}
                      </Badge>
                      {idx < pathResult.explanation.length - 1 && (
                        <Icon name="arrow_forward" size="sm" className="text-cm-muted" />
                      )}
                    </span>
                  ))}
                </div>
                <Link to={`/world/map?highlight=${encodeURIComponent(pathResult.nodes.join(','))}`}>
                  <Button size="sm" variant="secondary">
                    <Icon name="3d_rotation" size="sm" />
                    <span>Show on graph ({pathResult.hops} hop{pathResult.hops === 1 ? '' : 's'})</span>
                  </Button>
                </Link>
              </div>
            ) : (
              <p className="font-body text-body-md text-cm-muted">
                {pathTarget.trim()
                  ? 'No connection path found yet. Connect with people on Discover to grow your graph.'
                  : 'Type a connected person or company name to compute the shortest path.'}
              </p>
            )}
          </Card>

          {/* 3. Warm Intros */}
          <Card className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-cm-text">Warm Intros</h2>
            <input
              type="text"
              value={targetCompany}
              onChange={(e) => setTargetCompany(e.target.value)}
              placeholder="Target company…"
              className="min-h-[42px] px-3 rounded-sm bg-cm-surface-2 border border-cm-border text-cm-text font-body text-body-md"
            />
            {warmIntros.length === 0 ? (
              <p className="font-body text-body-md text-cm-muted">
                No 2-hop warm intros found for "{targetCompany || '…'}" in your current edges.
              </p>
            ) : (
              warmIntros.map((w) => (
                <div key={w.via.id} className="p-3 rounded-md bg-cm-surface-2 border border-cm-border flex flex-col gap-2">
                  <p className="font-label text-label-md text-cm-text">
                    Via {w.via.name} → {w.targets.map((x) => x.name).join(', ')}
                  </p>
                  <p className="font-body text-body-md text-cm-muted">{w.draft}</p>
                </div>
              ))
            )}
          </Card>

          {/* 4. Weak Ties */}
          <Card className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-cm-text">
              Weak Ties (45+ days idle)
            </h2>
            {weakTies.length === 0 ? (
              <p className="font-body text-body-md text-cm-muted">
                No dormant connections (&gt;45 days) in your graph yet.
              </p>
            ) : (
              weakTies.map((wt) => (
                <div key={wt.person.id} className="p-3 rounded-md bg-cm-surface-2 border border-cm-border flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-cm-text">{wt.person.name}</span>
                    <Badge tone="warning">{wt.daysIdle}d idle</Badge>
                  </div>
                  <p className="font-body text-body-md text-cm-muted">{wt.templates[0]}</p>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
