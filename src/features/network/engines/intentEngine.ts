import type { LifeStage, MatchReason, Openness, Person, UserSignals } from '../../_shared/types';

export interface IntentQuery {
  raw: string;
  topics: string[];
  opennessNeeded: Openness[];
}

const LEXICON: Record<string, string[]> = {
  ml: ['machine learning', 'deep learning', 'pytorch', 'ai', 'python'],
  ai: ['machine learning', 'llm', 'python'],
  fintech: ['finance', 'payments', 'upi', 'saas', 'wealth'],
  pm: ['product management', 'product sense', 'sql', 'analytics'],
  product: ['product management', 'product sense', 'growth'],
  react: ['typescript', 'frontend', 'javascript'],
  cloud: ['aws', 'kubernetes', 'docker', 'system design'],
  neet: ['biology', 'medical', 'mbbs', 'ncert'],
};

export function parseIntent(raw: string): IntentQuery {
  const lower = raw.toLowerCase();
  const tokens = lower
    .split(/[^a-z0-9.+#-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const expanded = new Set<string>(tokens);
  for (const t of tokens) {
    for (const syn of LEXICON[t] ?? []) {
      expanded.add(syn);
    }
  }

  const opennessNeeded: Openness[] = [];
  if (lower.includes('learn') || lower.includes('mentor') || lower.includes('prepare')) {
    opennessNeeded.push('mentorship');
  }
  if (lower.includes('build') || lower.includes('cofounder') || lower.includes('team')) {
    opennessNeeded.push('collaboration');
  }
  if (lower.includes('break into') || lower.includes('switch') || opennessNeeded.length === 0) {
    opennessNeeded.push('just-connecting');
  }

  return {
    raw,
    topics: Array.from(expanded),
    opennessNeeded,
  };
}

const STAGE_ORDER: Record<LifeStage, number> = {
  child: 0,
  student: 1,
  'young-pro': 2,
  adult: 3,
};

export interface PersonMatchResult {
  score: number;
  reasons: MatchReason[];
}

export function scorePersonMatch(
  person: Person,
  signals: UserSignals,
  intent?: IntentQuery,
): PersonMatchResult {
  const userTopics = new Set([
    ...signals.learningTopics.map((t) => t.toLowerCase()),
    ...signals.skills.map((s) => s.toLowerCase()),
    ...signals.goals.flatMap((g) => g.tags.map((t) => t.toLowerCase())),
    ...(intent?.topics ?? []),
  ]);

  const personTokens = new Set([
    ...person.skills.map((s) => s.toLowerCase()),
    ...person.topics.map((t) => t.toLowerCase()),
    person.domain.toLowerCase(),
    ...(person.company ? [person.company.toLowerCase()] : []),
  ]);

  let overlapCount = 0;
  const matchedTerms: string[] = [];
  for (const pt of personTokens) {
    for (const ut of userTopics) {
      if (pt.includes(ut) || ut.includes(pt)) {
        overlapCount++;
        matchedTerms.push(pt);
        break;
      }
    }
  }

  const interestOverlap = userTopics.size > 0 ? Math.min(1, overlapCount / Math.min(4, userTopics.size)) : 0.4;
  const skillComplement = Math.min(1, person.skills.length * 0.15 + (overlapCount > 0 ? 0.3 : 0));

  const needed = intent?.opennessNeeded ?? ['mentorship', 'collaboration'];
  const opennessFit = person.openness.some((o) => needed.includes(o)) ? 1 : 0.4;

  const delta = STAGE_ORDER[person.lifeStage] - STAGE_ORDER[signals.stage];
  const stageProximity = delta === 1 ? 1.0 : delta === 0 ? 0.9 : delta === 2 ? 0.85 : 0.55;

  const tieStrength = Math.min(1, person.strength);

  const score = Math.max(
    15,
    Math.min(
      99,
      Math.round(
        100 *
          (0.3 * interestOverlap +
            0.25 * skillComplement +
            0.2 * opennessFit +
            0.15 * stageProximity +
            0.1 * tieStrength),
      ),
    ),
  );

  const reasons: MatchReason[] = [];
  if (matchedTerms.length > 0) {
    reasons.push({
      kind: 'interest',
      text: `Shares focus in ${Array.from(new Set(matchedTerms)).slice(0, 3).join(', ')}`,
      weight: 0.3 * interestOverlap,
    });
  }
  if (person.signals[0]) {
    reasons.push({
      kind: 'skill',
      text: person.signals[0].text,
      weight: 0.25,
    });
  }
  if (person.openness.length > 0) {
    reasons.push({
      kind: 'interest',
      text: `Open to ${person.openness.join(' & ')}`,
      weight: 0.2 * opennessFit,
    });
  }

  return { score, reasons: reasons.slice(0, 3) };
}
