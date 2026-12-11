import { DOMAIN_COLORS } from '../../../_shared/domain';
import type { ConnectionEdge, Domain, Person } from '../../../_shared/types';

export interface GraphNode {
  id: string;
  name: string;
  kind: 'user' | 'hub' | 'person' | 'cluster';
  domain?: Domain;
  color: string;
  val: number;
  person?: Person;
}

export interface GraphLink {
  source: string;
  target: string;
  strength: number;
  highlighted?: boolean;
}

export interface GraphDataModel {
  nodes: GraphNode[];
  links: GraphLink[];
}

const MAX_PERSON_NODES = 150;

export function buildGraphModel(params: {
  userName: string;
  people: Person[];
  edges: ConnectionEdge[];
  connectedIds: string[];
  highlightPath?: string[];
}): GraphDataModel {
  const { userName, people, edges, connectedIds, highlightPath = [] } = params;
  const connectedSet = new Set(connectedIds);
  const highlightSet = new Set(highlightPath);

  const activePeople = people.filter((p) => connectedSet.has(p.id) || highlightSet.has(p.id));
  const capped = activePeople.slice(0, MAX_PERSON_NODES);
  const overflowCount = Math.max(0, activePeople.length - MAX_PERSON_NODES);

  const nodes: GraphNode[] = [
    {
      id: 'me',
      name: userName && userName !== 'You' ? userName : 'You',
      kind: 'user',
      color: '#4338CA',
      val: 10,
    },
  ];

  const domainsPresent = new Set<Domain>();
  for (const p of capped) domainsPresent.add(p.domain);

  for (const dom of domainsPresent) {
    nodes.push({
      id: `hub:${dom}`,
      name: dom.toUpperCase(),
      kind: 'hub',
      domain: dom,
      color: DOMAIN_COLORS[dom],
      val: 6,
    });
  }

  for (const p of capped) {
    nodes.push({
      id: p.id,
      name: p.name,
      kind: 'person',
      domain: p.domain,
      color: DOMAIN_COLORS[p.domain],
      val: 2 + 6 * Math.max(0.2, p.strength),
      person: p,
    });
  }

  if (overflowCount > 0) {
    nodes.push({
      id: 'cluster:overflow',
      name: `${overflowCount} more connections`,
      kind: 'cluster',
      color: '#64748B',
      val: 5,
    });
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  const links: GraphLink[] = [];

  for (const dom of domainsPresent) {
    links.push({ source: 'me', target: `hub:${dom}`, strength: 0.4 });
  }

  for (const e of edges) {
    if (!nodeIds.has(e.from) || !nodeIds.has(e.to)) continue;
    const isHighlighted =
      highlightPath.length > 1 &&
      highlightPath.some(
        (n, idx) =>
          idx < highlightPath.length - 1 &&
          ((n === e.from && highlightPath[idx + 1] === e.to) ||
            (n === e.to && highlightPath[idx + 1] === e.from)),
      );
    links.push({
      source: e.from,
      target: e.to,
      strength: e.strength,
      highlighted: isHighlighted,
    });
  }

  // Ensure every capped person has at least a domain hub link
  for (const p of capped) {
    if (!links.some((l) => l.source === p.id || l.target === p.id)) {
      links.push({ source: `hub:${p.domain}`, target: p.id, strength: 0.3 });
    }
  }

  return { nodes, links };
}
