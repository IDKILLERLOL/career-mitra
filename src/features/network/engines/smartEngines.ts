import { daysUntil } from '../../_shared/notifications';
import type { ConnectionEdge, PathResult, Person, UserSignals } from '../../_shared/types';
import { parseIntent, scorePersonMatch } from './intentEngine';

export function findWhoCanHelp(
  people: Person[],
  signals: UserSignals,
  topic: string,
): Array<{ person: Person; score: number; reason: string }> {
  const intent = parseIntent(topic);
  return people
    .map((p) => {
      const m = scorePersonMatch(p, signals, intent);
      return {
        person: p,
        score: m.score,
        reason: m.reasons[0]?.text ?? p.headline,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

export interface WarmIntroResult {
  via: Person;
  targets: Person[];
  hops: number;
  draft: string;
}

export function findWarmIntros(
  people: Person[],
  edges: ConnectionEdge[],
  targetCompany: string,
): WarmIntroResult[] {
  const q = targetCompany.trim().toLowerCase();
  if (!q) return [];

  const byId = new Map(people.map((p) => [p.id, p]));
  const firstDegreeIds = new Set(
    edges.filter((e) => e.from === 'me' || e.to === 'me').map((e) => (e.from === 'me' ? e.to : e.from)),
  );

  const results: WarmIntroResult[] = [];
  for (const viaId of firstDegreeIds) {
    const via = byId.get(viaId);
    if (!via) continue;

    const neighborIds = edges
      .filter((e) => e.from === viaId || e.to === viaId)
      .map((e) => (e.from === viaId ? e.to : e.from))
      .filter((id) => id !== 'me');

    const targets = neighborIds
      .map((id) => byId.get(id))
      .filter((p): p is Person => Boolean(p && p.company?.toLowerCase().includes(q)));

    if (targets.length > 0) {
      results.push({
        via,
        targets,
        hops: 2,
        draft: `Hi ${via.name.split(' ')[0]}, hope you're doing well! I noticed you're connected with ${targets[0].name} at ${targets[0].company}. I'm exploring roles there—would you be open to a brief intro?`,
      });
    }
  }

  return results.sort((a, b) => b.targets.length - a.targets.length || b.via.strength - a.via.strength);
}

export interface WeakTieSuggestion {
  person: Person;
  daysIdle: number;
  templates: string[];
}

export function findWeakTies(
  people: Person[],
  edges: ConnectionEdge[],
): WeakTieSuggestion[] {
  const byId = new Map(people.map((p) => [p.id, p]));
  const out: WeakTieSuggestion[] = [];

  for (const edge of edges) {
    if (edge.from !== 'me' && edge.to !== 'me') continue;
    const otherId = edge.from === 'me' ? edge.to : edge.from;
    const person = byId.get(otherId);
    if (!person) continue;

    const lastAt = edge.lastInteractionAt ?? person.lastInteractionAt;
    if (!lastAt) continue;
    const daysIdle = -daysUntil(lastAt);
    if (daysIdle >= 45 && edge.strength < 0.4) {
      out.push({
        person,
        daysIdle,
        templates: [
          `Hi ${person.name.split(' ')[0]}, it's been a while! Congrats on your recent work at ${person.company ?? 'your team'}—would love to catch up briefly.`,
          `Hi ${person.name.split(' ')[0]}, I'm diving deeper into ${person.skills[0] ?? person.domain} and remembered our earlier chat. Any quick pointers?`,
          `Hey ${person.name.split(' ')[0]}, hope things are going well in ${person.city}! Would you have 10 minutes next week for a quick coffee/call?`,
        ],
      });
    }
  }
  return out;
}

export function findShortestPath(
  people: Person[],
  edges: ConnectionEdge[],
  targetIdOrCompany: string,
  maxDepth = 4,
): PathResult | null {
  const q = targetIdOrCompany.trim().toLowerCase();
  if (!q) return null;

  const byId = new Map(people.map((p) => [p.id, p]));
  const targetIds = new Set(
    people
      .filter((p) => p.id === targetIdOrCompany || p.name.toLowerCase().includes(q) || p.company?.toLowerCase().includes(q))
      .map((p) => p.id),
  );
  if (targetIds.size === 0) return null;

  // Build undirected adjacency
  const adj = new Map<string, ConnectionEdge[]>();
  const addEdge = (u: string, edge: ConnectionEdge) => {
    const list = adj.get(u) ?? [];
    list.push(edge);
    adj.set(u, list);
  };
  for (const e of edges) {
    addEdge(e.from, e);
    addEdge(e.to, e);
  }

  const queue: Array<{ node: string; path: string[]; edgePath: ConnectionEdge[] }> = [
    { node: 'me', path: ['me'], edgePath: [] },
  ];
  const visited = new Set<string>(['me']);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.path.length - 1 >= maxDepth) continue;

    for (const edge of adj.get(curr.node) ?? []) {
      const nextNode = edge.from === curr.node ? edge.to : edge.from;
      if (visited.has(nextNode)) continue;
      visited.add(nextNode);

      const nextPath = [...curr.path, nextNode];
      const nextEdges = [...curr.edgePath, edge];

      if (targetIds.has(nextNode)) {
        const explanation = nextPath.map((id) =>
          id === 'me' ? 'You' : byId.get(id)?.name ?? id,
        );
        return {
          nodes: nextPath,
          edges: nextEdges,
          hops: nextPath.length - 1,
          explanation,
        };
      }

      queue.push({ node: nextNode, path: nextPath, edgePath: nextEdges });
    }
  }

  return null;
}
