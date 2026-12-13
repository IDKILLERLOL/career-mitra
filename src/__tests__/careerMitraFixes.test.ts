import { describe, expect, it } from 'vitest';
import opportunitiesPageSource from '../features/opportunities/pages/OpportunitiesPage.tsx?raw';
import {
  buildStructuredStudyPlan,
  generateAdaptiveSyllabusQuiz,
  generateDailyStudySchedule,
} from '../lib/learningEngine';
import { generateGoalRoadmap } from '../lib/goalEngine';
import {
  buildSampleFriendships,
  enrichSampleUserFields,
  isExistingSampleUser,
} from '../lib/sampleNetworkHelper';
import { normalizeFirestoreOpportunity } from '../features/opportunities/services/opportunityStore';
import { validateAvatarFile } from '../lib/avatarUpload';
import authContextSource from '../context/AuthContext.jsx?raw';
import profilePageSource from '../pages/ProfilePage.jsx?raw';
import profileMenuSource from '../components/ProfileMenu.jsx?raw';
import supportSectionSource from '../components/SupportSection.jsx?raw';
import networkStoreSource from '../features/network/services/networkStore.ts?raw';
import firestoreRulesSource from '../../firestore.rules?raw';

describe('Learn — Intelligent Syllabus Engine', () => {
  const sampleSyllabus = `Subject: Computer Science
Unit 1: Data Structures
- Arrays: indexing, traversal, two-pointer techniques
- Linked Lists: singly linked list, cycle detection
Unit 2: Recursion & Trees
- Dynamic Programming: memoization, tabulation, knapsack`;

  it('parses subjects, chapters, topics, subtopics and generates daily plan with courses & videos', () => {
    const plan = buildStructuredStudyPlan({
      syllabusText: sampleSyllabus,
      dailyMinutes: 60,
      stage: 'student',
    });

    expect(plan.subjects.length).toBeGreaterThanOrEqual(1);
    expect(plan.topics.map((t) => t.title)).toEqual([
      'Arrays',
      'Linked Lists',
      'Dynamic Programming',
    ]);
    expect(plan.topics[0].subtopics).toContain('indexing');
    expect(plan.topics[0].recommendedCourses.length).toBeGreaterThan(0);
    expect(plan.topics[0].recommendedVideos.length).toBeGreaterThan(0);
    expect(plan.dailyPlan.length).toBeGreaterThanOrEqual(1);
    for (const day of plan.dailyPlan) {
      expect(day.tasks.length).toBeGreaterThan(0);
    }
  });

  it('generates syllabus-strict adaptive quizzes targeting weak/hard/unstudied topics and feeds back to schedule', () => {
    const plan = buildStructuredStudyPlan({ syllabusText: sampleSyllabus, dailyMinutes: 60 });
    const topics = plan.topics.map((t, idx) => ({
      ...t,
      id: `t-${idx}`,
      status: idx === 0 ? 'Done' : 'Not Started',
      needsRevision: idx === 1,
      incorrectCount: idx === 1 ? 2 : 0,
    }));

    const questions = generateAdaptiveSyllabusQuiz(topics, [], 4);
    expect(questions.length).toBe(4);
    for (const q of questions) {
      expect(['Arrays', 'Linked Lists', 'Dynamic Programming']).toContain(q.topicTitle);
      expect(q.options.length).toBe(4);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
    // Weak topic ('Linked Lists') should be prioritized first
    expect(questions[0].topicTitle).toBe('Linked Lists');

    const updatedPlan = generateDailyStudySchedule(topics, { dailyMinutes: 60 }) as Array<{
      tasks: Array<{ isRevision: boolean; topicTitle: string }>;
    }>;
    expect(updatedPlan[0].tasks[0].isRevision).toBe(true);
    expect(updatedPlan[0].tasks[0].topicTitle).toBe('Linked Lists');
  });
});

describe('Goals — Specific Personalised Roadmaps', () => {
  const BANNED_GENERIC = /define your outcome|practice consistently|review and improve|follow your plan/i;

  it('builds prerequisite-ordered roadmap for Learn Arrays in Programming', () => {
    const roadmap = generateGoalRoadmap({
      title: 'Learn Arrays in Programming',
      category: 'Learning',
      skillLevel: 'Beginner',
    });

    expect(roadmap.prerequisites.length).toBeGreaterThanOrEqual(2);
    expect(roadmap.prerequisitesIntro.toLowerCase()).toContain('memory');
    expect(roadmap.milestones.length).toBeGreaterThanOrEqual(4);
    const combinedText = JSON.stringify(roadmap);
    expect(combinedText).not.toMatch(BANNED_GENERIC);
    expect(combinedText.toLowerCase()).toContain('indexing');
    expect(combinedText.toLowerCase()).toContain('loop');
  });

  it('builds concrete roadmaps across Career, Financial, Health, and Personal categories', () => {
    const cases = [
      { title: 'Land a Frontend Internship', category: 'Career' },
      { title: 'Save ₹1,00,000 emergency fund', category: 'Financial' },
      { title: 'Run a 5K without stopping', category: 'Health' },
      { title: 'Speak conversational Spanish', category: 'Personal' },
    ];
    for (const c of cases) {
      const roadmap = generateGoalRoadmap({ ...c, skillLevel: 'Beginner' });
      expect(roadmap.milestones.length).toBeGreaterThanOrEqual(3);
      for (const m of roadmap.milestones) {
        expect(m.tasks.length).toBeGreaterThan(0);
        expect(m.measurableOutcome.length).toBeGreaterThan(10);
      }
      expect(JSON.stringify(roadmap)).not.toMatch(BANNED_GENERIC);
    }
  });
});

describe('Opportunities — Normalization & No-API Search', () => {
  it('normalizes legacy/seeded Firestore opportunity records safely', () => {
    const norm = normalizeFirestoreOpportunity(
      'sch-1',
      {
        title: 'National Merit Scholarship',
        type: 'Scholarships',
        organization: 'Ministry of Education',
        description: 'Support for STEM undergraduates.',
        eligibility: 'Family income below 6 LPA; 75% in Class 12',
        award: '₹50,000/year',
        deadline: '2026-12-31',
      },
      'opportunities',
    );
    expect(norm.category).toBe('scholarship');
    expect(norm.org).toBe('Ministry of Education');
    expect(norm.eligibilitySummary).toContain('Family income');
    expect(norm.source.name).toBe('Ministry of Education');
  });

  it('does not call discoverLiveOpportunities or /api/discover-opportunities in OpportunitiesPage', () => {
    expect(opportunitiesPageSource).not.toMatch(/discoverLiveOpportunities|\/api\/discover-opportunities/);
  });
});

describe('Network — Sample Profiles & Symmetric Connections', () => {
  it('identifies existing sample users, enriches without sensitive fields, and builds symmetric friendships', () => {
    expect(isExistingSampleUser('user_1', { displayName: 'Rohan', email: 'rohan@example.com' })).toBe(true);
    expect(
      isExistingSampleUser('real-uid-123', {
        displayName: 'Owner',
        email: 'i.doshi30@gmail.com',
        onboardingComplete: true,
        lastActiveDate: '2026-12-12',
      }),
    ).toBe(false);

    const enriched = enrichSampleUserFields('user_1', { displayName: 'Aarav Sen (Sample)' }, 0);
    expect(enriched.userPatch.communityDiscoverable).toBe(true);
    expect(enriched.userPatch.isSample).toBe(true);
    expect('email' in enriched.peerProfile).toBe(false);
    expect(enriched.peerProfile.headline.length).toBeGreaterThan(10);

    const ids = ['u1', 'u2', 'u3', 'u4', 'u5'];
    const { friendships, friendIdsByUid } = buildSampleFriendships(ids) as {
      friendships: Array<{ id: string }>;
      friendIdsByUid: Record<string, string[]>;
    };
    expect(friendships.length).toBeGreaterThan(0);
    // Isolated last user when >= 4 users
    expect(friendIdsByUid.u5).toEqual([]);
    // Bidirectional symmetry & no duplicates
    for (const [a, listA] of Object.entries(friendIdsByUid)) {
      expect(new Set(listA).size).toBe(listA.length);
      for (const b of listA) {
        expect(friendIdsByUid[b]).toContain(a);
      }
    }
  });
});

describe('Profile Picture Upload, Top Toasts, Privacy Relocation & Support Upgrade', () => {
  it('validates avatar image files properly', () => {
    expect(validateAvatarFile(null)).toBeTruthy();
    expect(validateAvatarFile({ name: 'doc.pdf', type: 'application/pdf', size: 1024 })).toBeTruthy();
    expect(validateAvatarFile({ name: 'huge.png', type: 'image/png', size: 6 * 1024 * 1024 })).toBeTruthy();
    expect(validateAvatarFile({ name: 'photo.jpg', type: 'image/jpeg', size: 250 * 1024 })).toBeNull();
    expect(validateAvatarFile({ name: 'avatar.webp', type: '', size: 100 * 1024 })).toBeNull();
  });

  it('positions global toasts at top-center with high z-index and purple/red borders', () => {
    expect(authContextSource).toContain('id="cm-toast"');
    expect(authContextSource).toContain('top-4');
    expect(authContextSource).toContain('z-[200]');
    expect(authContextSource).toContain('#8B5CF6');
    expect(authContextSource).toContain('var(--danger)');
  });

  it('relocates discoverability toggle to Profile page and dedicates Support view solely to Support', () => {
    expect(profilePageSource).toContain('Discoverable in Career Mitra Networking');
    expect(profilePageSource).toContain('<SupportSection');
    expect(profileMenuSource).not.toContain('Networking Privacy &amp; Safety Support');
    expect(profileMenuSource).toContain('/app/profile/support');
  });

  it('includes ticket form, collapsible FAQs, and quick-action options in SupportSection', () => {
    expect(supportSectionSource).toContain('Issue Category');
    expect(supportSectionSource).toContain('Subject');
    expect(supportSectionSource).toContain('Description');
    expect(supportSectionSource).toContain('Report a Bug');
    expect(supportSectionSource).toContain('Account & Profile Help');
    expect(supportSectionSource).toContain('General Feedback');
    expect(supportSectionSource).toContain('FAQ &amp; Common Issues');
    expect(supportSectionSource).toContain('aria-expanded');
  });

  it('allows full avatar data URLs in networkStore and firestore.rules', () => {
    expect(networkStoreSource).toContain('MAX_AVATAR_URL_LEN = 150000');
    expect(firestoreRulesSource).toContain("isValidOptionalString(data, 'photoURL', 150000)");
  });
});
