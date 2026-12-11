'use client';

import { useEffect, useMemo, useState } from 'react';
import { DOMAIN_COLORS, DOMAIN_LABELS } from '../../_shared/domain';
import { useCopy } from '../../_shared/i18n';
import { Link, useSearchParams } from '../../_shared/router';
import { useUserSignals } from '../../_shared/shellAdapter';
import type { ConnectionEdge, Domain, Person } from '../../_shared/types';
import { Icon } from '../../_shared/ui/Icon';
import { Badge, Button, Card, EmptyState, Segmented } from '../../_shared/ui/Primitives';
import { WorldTabs } from '../../_shared/ui/WorldTabs';
import { NetworkSubnav } from '../components/NetworkSubnav';
import { ConnectionGraph } from '../components/graph/ConnectionGraph';
import { buildGraphModel, type GraphNode } from '../components/graph/graphModel';
import { useWebGLCapability } from '../components/graph/useWebGLCapability';
import { getConnectedIds, getConnectionEdges, getDiscoveredPeople } from '../services/networkStore';

export function GraphPage() {
  const t = useCopy();
  const { signals } = useUserSignals();
  const [searchParams] = useSearchParams();
  const cap = useWebGLCapability();

  const [people, setPeople] = useState<Person[]>([]);
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [edges, setEdges] = useState<ConnectionEdge[]>([]);
  const [domainFilter, setDomainFilter] = useState<Domain | 'all'>('all');
  const [mode, setMode] = useState<'3d' | '2d' | 'list'>('3d');
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const highlightParam = searchParams.get('highlight');
  const highlightPath = useMemo(
    () => (highlightParam ? highlightParam.split(',').filter(Boolean) : []),
    [highlightParam],
  );

  useEffect(() => {
    void Promise.all([getDiscoveredPeople(), getConnectedIds(), getConnectionEdges()]).then(
      ([p, c, e]) => {
        setPeople(p);
        setConnectedIds(c);
        setEdges(e);
      },
    );
  }, []);

  const filteredPeople = useMemo(
    () => (domainFilter === 'all' ? people : people.filter((p) => p.domain === domainFilter)),
    [people, domainFilter],
  );

  const graphData = useMemo(
    () =>
      buildGraphModel({
        userName: signals.name,
        people: filteredPeople,
        edges,
        connectedIds,
        highlightPath,
      }),
    [signals.name, filteredPeople, edges, connectedIds, highlightPath],
  );

  const hasConnections = connectedIds.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-cm-text">{t('net.sub.graph')}</h1>
          <p className="font-body text-body-md text-cm-muted">
            Client-side only · {cap.reason} · Positions are never stored or shared
          </p>
        </div>

        <Segmented
          ariaLabel="Graph view mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: '3d', label: t('net.view3D') },
            { value: '2d', label: t('net.view2D') },
            { value: 'list', label: t('net.viewAsList') },
          ]}
        />
      </div>

      <WorldTabs />
      <NetworkSubnav />

      {/* Filters + Always-Visible Legend */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {(Object.keys(DOMAIN_COLORS) as Domain[]).map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => setDomainFilter((prev) => (prev === dom ? 'all' : dom))}
              className={`cm-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-label text-label-sm ${
                domainFilter === dom
                  ? 'bg-cm-primary-soft border-cm-primary text-cm-on-primary-soft'
                  : 'bg-cm-surface-2 border-cm-border text-cm-text'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: DOMAIN_COLORS[dom] }}
                aria-hidden="true"
              />
              <span>{DOMAIN_LABELS[dom].split(' ')[0]}</span>
            </button>
          ))}
        </div>
        <span className="font-label text-label-sm text-cm-muted">
          Node size = tie strength · {connectedIds.length} connection(s)
        </span>
      </Card>

      {!hasConnections ? (
        <EmptyState
          icon="3d_rotation"
          title="Connect with people to build your 3D graph"
          body="Your 3D Connection Graph grows live as you connect with developers, mentors, and peers on Discover."
          action={
            <Link to="/world/people">
              <Button>
                <Icon name="person_search" size="sm" />
                <span>Discover people</span>
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2">
            <ConnectionGraph data={graphData} mode={mode} onSelectNode={setSelectedNode} />
          </div>

          <Card className="flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-cm-text">
              {selectedNode ? selectedNode.name : 'Select a node'}
            </h2>
            {selectedNode?.person ? (
              <>
                <p className="font-body text-body-md text-cm-muted">
                  {selectedNode.person.headline}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.person.skills.map((s) => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
                {selectedNode.person.platforms[0]?.url && (
                  <a
                    href={selectedNode.person.platforms[0].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2"
                  >
                    <Button size="sm" className="w-full">
                      <Icon name="open_in_new" size="sm" />
                      <span>Open profile</span>
                    </Button>
                  </a>
                )}
              </>
            ) : (
              <p className="font-body text-body-md text-cm-muted">
                Click any person node in the graph (or list) to inspect shared context and reach out.
              </p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
