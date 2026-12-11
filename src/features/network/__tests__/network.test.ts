import { describe, expect, it } from 'vitest';
import graphModelSource from '../components/graph/graphModel.ts?raw';
import type { ConnectionEdge, Person } from '../../_shared/types';
import { parseIntent } from '../engines/intentEngine';
import { findShortestPath, findWarmIntros, findWeakTies } from '../engines/smartEngines';

describe('intentEngine', () => {
  it('expands ML, fintech, and PM intent queries deterministically', () => {
    const ml = parseIntent('I want to learn ML');
    expect(ml.topics).toContain('machine learning');
    expect(ml.opennessNeeded).toContain('mentorship');

    const fin = parseIntent("I'm building a fintech app");
    expect(fin.topics).toContain('fintech');
    expect(fin.opennessNeeded).toContain('collaboration');

    const pm = parseIntent('I want to break into product management');
    expect(pm.topics).toContain('product management');
    expect(pm.opennessNeeded).toContain('just-connecting');
  });
});

describe('smartEngines BFS, Warm Intros, Weak Ties', () => {
  const people: Person[] = [
    {
      id: 'p1',
      name: 'Alice',
      headline: 'Staff Eng',
      role: 'Staff Eng',
      company: 'Razorpay',
      city: 'Bengaluru',
      lifeStage: 'young-pro',
      domain: 'tech',
      skills: ['Go'],
      topics: [],
      openness: ['mentorship'],
      platforms: [{ platform: 'github', tier: 'T3' }],
      signals: [],
      strength: 0.8,
    },
    {
      id: 'p2',
      name: 'Bob',
      headline: 'Cloud Eng',
      role: 'Cloud Eng',
      company: 'Google India',
      city: 'Bengaluru',
      lifeStage: 'young-pro',
      domain: 'tech',
      skills: ['Kubernetes'],
      topics: [],
      openness: ['just-connecting'],
      platforms: [{ platform: 'linkedin', tier: 'T2' }],
      signals: [],
      strength: 0.3,
    },
    {
      id: 'p3',
      name: 'Charlie',
      headline: 'Dormant Contact',
      role: 'Architect',
      company: 'Zerodha',
      city: 'Bengaluru',
      lifeStage: 'adult',
      domain: 'tech',
      skills: ['PostgreSQL'],
      topics: [],
      openness: ['mentorship'],
      platforms: [{ platform: 'github', tier: 'T3' }],
      signals: [],
      lastInteractionAt: '2026-08-01',
      strength: 0.25,
    },
  ];

  const edges: ConnectionEdge[] = [
    { from: 'me', to: 'p1', strength: 0.8 },
    { from: 'p1', to: 'p2', strength: 0.7 },
    { from: 'p2', to: 'p1', strength: 0.7 }, // cycle
    { from: 'me', to: 'p3', strength: 0.25, lastInteractionAt: '2026-08-01' },
  ];

  it('finds shortest BFS path even with cycles and returns null when unreachable', () => {
    const pathRes = findShortestPath(people, edges, 'Google');
    expect(pathRes).not.toBeNull();
    expect(pathRes?.hops).toBe(2);
    expect(pathRes?.nodes).toEqual(['me', 'p1', 'p2']);

    const missing = findShortestPath(people, edges, 'NonexistentCorp');
    expect(missing).toBeNull();
  });

  it('finds warm intros and weak ties', () => {
    const intros = findWarmIntros(people, edges, 'Google');
    expect(intros).toHaveLength(1);
    expect(intros[0].via.id).toBe('p1');

    const weak = findWeakTies(people, edges);
    expect(weak.some((w) => w.person.id === 'p3')).toBe(true);
  });
});

describe('Graph privacy invariant', () => {
  it('graphModel has zero fetch or firebase imports', () => {
    expect(graphModelSource).not.toMatch(/\bfetch\s*\(/);
    expect(graphModelSource).not.toMatch(/firebase/);
  });
});
