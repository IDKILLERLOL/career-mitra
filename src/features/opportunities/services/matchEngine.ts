import { daysUntil } from '../../_shared/notifications';
import { sharedTags, uniqueTags } from '../../_shared/tags';
import type {
  JobOpportunity,
  MatchReason,
  MatchResult,
  Opportunity,
  Scholarship,
  UserSignals,
} from '../../_shared/types';

function normalizeToken(s: string): string {
  return s.trim().toLowerCase();
}

const SKILL_ALIASES: Record<string, string[]> = {
  typescript: ['ts', 'javascript', 'js'],
  react: ['reactjs', 'frontend'],
  'node.js': ['nodejs', 'node', 'backend'],
  kubernetes: ['k8s'],
  aws: ['cloud', 'amazon web services'],
  'machine learning': ['ml', 'ai'],
  biology: ['pcb', 'life sciences', 'ncert biology'],
  python: ['python basics', 'pandas'],
};

function skillMatches(userSkills: Set<string>, target: string): boolean {
  const norm = normalizeToken(target);
  if (userSkills.has(norm)) return true;
  for (const u of userSkills) {
    if (u.includes(norm) || norm.includes(u)) return true;
    const aliases = SKILL_ALIASES[u] ?? [];
    if (aliases.includes(norm)) return true;
    const revAliases = SKILL_ALIASES[norm] ?? [];
    if (revAliases.includes(u)) return true;
  }
  return false;
}

function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a.map(normalizeToken));
  const setB = new Set(b.map(normalizeToken));
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : inter / union;
}

export function computeOpportunityMatch(
  opportunity: Opportunity,
  signals: UserSignals,
): MatchResult {
  const userSkillSet = new Set(signals.skills.map(normalizeToken));
  // Everything the user is interested in or already knows. Tag overlap against
  // this set is what makes relevance "most tags in common" rather than a vague
  // domain guess.
  const userTags = uniqueTags([
    ...(signals.skills ?? []),
    ...(signals.interests ?? []),
    ...(signals.learningTopics ?? []),
  ]);
  const commonTags = sharedTags(userTags, opportunity.tags);
  const reasons: MatchReason[] = [];
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const blockedBy: string[] = [];

  // 1. Skill fit (0.35)
  let skillFit = 0.5;
  if (opportunity.category === 'job') {
    const job = opportunity as JobOpportunity;
    const req = job.requiredSkills ?? [];
    const nice = job.niceToHave ?? [];
    let totalWeight = 0;
    let earnedWeight = 0;
    for (const s of req) {
      totalWeight += 2;
      if (skillMatches(userSkillSet, s)) {
        earnedWeight += 2;
        matchedSkills.push(s);
      } else {
        missingSkills.push(s);
      }
    }
    for (const s of nice) {
      totalWeight += 1;
      if (skillMatches(userSkillSet, s)) {
        earnedWeight += 1;
        matchedSkills.push(s);
      }
    }
    skillFit = totalWeight > 0 ? earnedWeight / totalWeight : 0.6;
    if (req.length > 0) {
      reasons.push({
        kind: 'skill',
        text: `You have ${matchedSkills.length} of ${req.length} required skills`,
        weight: 0.35 * skillFit,
      });
    }
  } else if (opportunity.category === 'course') {
    const taught = opportunity.skillsTaught ?? [];
    const gapsToGain = taught.filter((s) => !skillMatches(userSkillSet, s));
    const topicOverlap = jaccard(signals.learningTopics, [...taught, ...opportunity.tags]);
    skillFit = Math.min(1, 0.4 + topicOverlap * 0.6 + (gapsToGain.length > 0 ? 0.2 : 0));
    if (gapsToGain.length > 0) {
      reasons.push({
        kind: 'skill',
        text: `Teaches ${gapsToGain.slice(0, 2).join(', ')} to expand your profile`,
        weight: 0.35 * skillFit,
      });
    }
  } else {
    const tagMatch = opportunity.tags.filter((t) => skillMatches(userSkillSet, t));
    skillFit = opportunity.tags.length > 0 ? Math.min(1, 0.35 + tagMatch.length * 0.2) : 0.5;
    if (tagMatch.length > 0) {
      reasons.push({
        kind: 'skill',
        text: `Aligns with your skills (${tagMatch.slice(0, 2).join(', ')})`,
        weight: 0.35 * skillFit,
      });
    }
  }

  // 2. Goal fit (0.25)
  const oppTokens = [
    opportunity.domain,
    ...opportunity.tags,
    ...opportunity.title.toLowerCase().split(/\W+/),
  ];
  let goalFit = 0.15;
  let bestGoalTitle = '';
  for (const g of signals.goals) {
    const gTokens = [g.domain, ...g.tags, ...g.title.toLowerCase().split(/\W+/)];
    const sim = jaccard(oppTokens, gTokens);
    if (sim > goalFit) {
      goalFit = Math.min(1, sim * 2.2);
      bestGoalTitle = g.title;
    }
  }
  if (bestGoalTitle) {
    reasons.push({
      kind: 'goal',
      text: `Matches your goal "${bestGoalTitle}"`,
      weight: 0.25 * goalFit,
    });
  }

  // 3. Eligibility fit (0.20)
  let eligibilityFit = 1.0;
  if (opportunity.category === 'scholarship') {
    const sch = opportunity as Scholarship;
    if (sch.ageMin !== undefined && signals.age !== undefined && signals.age < sch.ageMin) {
      blockedBy.push(`Minimum age is ${sch.ageMin} (your profile: ${signals.age})`);
    }
    if (sch.ageMax !== undefined && signals.age !== undefined && signals.age > sch.ageMax) {
      blockedBy.push(`Maximum age is ${sch.ageMax} (your profile: ${signals.age})`);
    }
    if (
      sch.incomeMax !== undefined &&
      signals.familyIncome !== undefined &&
      signals.familyIncome > sch.incomeMax
    ) {
      blockedBy.push(
        `Family income cap is ₹${sch.incomeMax.toLocaleString('en-IN')} (your profile: ₹${signals.familyIncome.toLocaleString('en-IN')})`,
      );
    }
    if (blockedBy.length > 0) {
      eligibilityFit = 0;
      reasons.push({
        kind: 'eligibility',
        text: blockedBy[0],
        weight: 0,
      });
    } else {
      reasons.push({
        kind: 'eligibility',
        text: 'Meets listed eligibility criteria',
        weight: 0.2,
      });
    }
  }

  // 4. Location fit (0.10)
  let locationFit = 0.6;
  if (opportunity.remote) {
    locationFit = 0.85;
  } else if (
    opportunity.city &&
    signals.city &&
    normalizeToken(opportunity.city) === normalizeToken(signals.city)
  ) {
    locationFit = 1.0;
    reasons.push({
      kind: 'location',
      text: `Located in ${opportunity.city}`,
      weight: 0.1,
    });
  } else if (opportunity.city) {
    locationFit = 0.3;
  }

  // 5. Urgency fit (0.10)
  let urgencyFit = 0.4;
  if (opportunity.deadline) {
    const days = daysUntil(opportunity.deadline);
    if (days >= 0 && days <= 14) {
      urgencyFit = 1.0;
      reasons.push({
        kind: 'deadline',
        text: `Closes in ${days} day${days === 1 ? '' : 's'}`,
        weight: 0.1,
      });
    } else if (days > 14 && days <= 30) {
      urgencyFit = 0.8;
    } else if (days > 30 && days <= 60) {
      urgencyFit = 0.5;
    } else if (days < 0) {
      urgencyFit = 0.1;
    }
  }

  const rawScore =
    100 *
    (0.35 * skillFit +
      0.25 * goalFit +
      0.2 * eligibilityFit +
      0.1 * locationFit +
      0.1 * urgencyFit);

  // Shared interest/skill tags are the strongest personal signal we have, so
  // each common tag adds a bounded boost on top of the fit score.
  const tagBoost = Math.min(15, commonTags.length * 3);
  if (commonTags.length > 0) {
    reasons.push({
      kind: 'interest',
      text: `${commonTags.length} tag${commonTags.length === 1 ? '' : 's'} in common: ${commonTags
        .slice(0, 3)
        .join(', ')}`,
      weight: 0.3 + Math.min(0.2, commonTags.length * 0.04),
    });
  }

  if (reasons.length === 0) {
    reasons.push({
      kind: 'interest',
      text: `Relevant to ${opportunity.domain} in your current stage`,
      weight: 0.2,
    });
  }

  reasons.sort((a, b) => b.weight - a.weight);

  return {
    score: Math.max(10, Math.min(99, Math.round(rawScore + tagBoost))),
    reasons: reasons.slice(0, 3),
    matchedSkills,
    missingSkills,
    sharedTags: commonTags,
    eligible: blockedBy.length === 0,
    blockedBy: blockedBy.length > 0 ? blockedBy : undefined,
  };
}
