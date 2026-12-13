export type LifeStage = 'child' | 'student' | 'young-pro' | 'adult';

export type ThemeMode = 'light' | 'dark' | 'bold';

export type Locale = 'en' | 'hi';

export type Domain =
  | 'tech'
  | 'finance'
  | 'design'
  | 'product'
  | 'medical'
  | 'learning'
  | 'business';

export type SourceTier = 'T1' | 'T2' | 'T3' | 'T4';

export interface SourceRef {
  name: string;
  tier: SourceTier;
  url: string;
  asOf: string;
  note?: string;
}

export type OpportunityCategory =
  | 'scholarship'
  | 'job'
  | 'course'
  | 'event'
  | 'financial';

interface OpportunityBase {
  id: string;
  category: OpportunityCategory;
  title: string;
  org: string;
  summary: string;
  domain: Domain;
  tags: string[];
  source: SourceRef;
  deadline?: string;
  city?: string;
  remote?: boolean;
  pinned?: boolean;
  goalIds?: string[];
  /** Stage affinity for sorting/relevance; eligibility is still checked dynamically. */
  stages?: LifeStage[];
  status?: string;
  creatorId?: string;
  eligibilitySummary?: string;
  stipend?: string;
}

export interface Scholarship extends OpportunityBase {
  category: 'scholarship';
  field: string[];
  ageMin?: number;
  ageMax?: number;
  incomeMax?: number;
  educationLevel: string;
  award: string;
  eligibilityNotes: string[];
}

export interface JobOpportunity extends OpportunityBase {
  category: 'job';
  role: string;
  experience: 'internship' | 'fresher' | '1-3y' | '3+y';
  stipendMin?: number;
  stipendMax?: number;
  requiredSkills: string[];
  niceToHave?: string[];
  board: 'linkedin' | 'internshala' | 'naukri' | 'company';
}

export interface CourseOpportunity extends OpportunityBase {
  category: 'course';
  provider: string;
  free: boolean;
  auditFree: boolean;
  hours?: number;
  skillsTaught: string[];
  syllabusTopics?: string[];
}

export interface EventOpportunity extends OpportunityBase {
  category: 'event';
  kind: 'hackathon' | 'workshop' | 'fest' | 'webinar';
  mode: 'online' | 'offline' | 'hybrid';
  startsAt: string;
  endsAt?: string;
  platform: 'devfolio' | 'unstop' | 'linkedin' | 'college';
}

export interface FinancialProduct extends OpportunityBase {
  category: 'financial';
  product: 'credit-card' | 'savings' | 'investment';
  issuer: string;
  facts: Record<string, number | string>;
  /** Reward rates per ₹100 or % cashback by spend category (groceries, travel, dining, utilities, shopping). */
  categoryRates?: Record<string, number>;
  annualFee?: number;
  feeWaiverSpend?: number;
  welcomeBenefitValue?: number;
  interestRate?: number;
  minBalance?: number;
  digitalScore?: number;
  accessibilityScore?: number;
  expectedReturnMid?: number;
  taxEfficiencyScore?: number;
  liquidityScore?: number;
  riskLevel?: 'low' | 'medium' | 'high';
  lockInMonths?: number;
  highlights?: string[];
}

export type Opportunity =
  | Scholarship
  | JobOpportunity
  | CourseOpportunity
  | EventOpportunity
  | FinancialProduct;

export interface MatchReason {
  kind: 'skill' | 'goal' | 'location' | 'deadline' | 'eligibility' | 'interest';
  text: string;
  weight: number;
}

export interface MatchResult {
  score: number;
  reasons: MatchReason[];
  matchedSkills: string[];
  missingSkills: string[];
  /** Interests/skills the user and the opportunity share, closest matches first. */
  sharedTags?: string[];
  eligible: boolean;
  blockedBy?: string[];
}

export type Openness = 'mentorship' | 'collaboration' | 'just-connecting';

export type Platform =
  | 'linkedin'
  | 'github'
  | 'twitter'
  | 'devfolio'
  | 'unstop'
  | 'career-mitra';

export interface PersonSignal {
  kind: 'post' | 'achievement' | 'project' | 'credential';
  text: string;
}

export interface SuccessPathStep {
  label: string;
  timeframe: string;
  detail: string;
}

export interface Person {
  id: string;
  name: string;
  headline: string;
  role: string;
  company?: string;
  college?: string;
  city: string;
  lifeStage: LifeStage;
  domain: Domain;
  skills: string[];
  topics: string[];
  openness: Openness[];
  platforms: {
    platform: Platform;
    handle?: string;
    url?: string;
    tier: SourceTier;
  }[];
  signals: PersonSignal[];
  linkedinUrl?: string;
  email?: string;
  isCommunityUser?: boolean;
  lastInteractionAt?: string;
  strength: number;
  successPath?: SuccessPathStep[];
}

export interface CollaborationPost {
  id: string;
  authorId: string;
  authorName?: string;
  authorRole?: string;
  building: string;
  needs: string[];
  offering: string[];
  openness: Openness[];
  postedAt: string;
  city?: string;
  domain: Domain;
}

export interface ConnectionEdge {
  from: string;
  to: string;
  strength: number;
  lastInteractionAt?: string;
}

export interface PathResult {
  nodes: string[];
  edges: ConnectionEdge[];
  hops: number;
  explanation: string[];
}

export interface ProfileDocument {
  id: string;
  kind: 'resume' | 'marksheet' | 'certificate' | 'id';
  name: string;
  sizeBytes?: number;
  updatedAt: string;
  url?: string;
}

export interface NotificationPrefs {
  opportunities: boolean;
  deadlines: '3d' | '7d' | '14d' | 'off';
  quietHours?: { from: string; to: string };
  channels: 'in-app'[];
}

export interface SpendingProfile {
  monthlyByCategory: {
    groceries: number;
    travel: number;
    dining: number;
    utilities: number;
    shopping: number;
  };
  annualFeeTolerance?: number;
  avgMonthlyBalance?: number;
  needLiquidity?: boolean;
  horizonYears?: number;
  monthlyCapacity?: number;
}

export interface UserSignals {
  id: string;
  name: string;
  email: string;
  phone?: string;
  dob?: string;
  college?: string;
  degree?: string;
  graduationYear?: string;
  stage: LifeStage;
  city?: string;
  age?: number;
  familyIncome?: number;
  educationLevel?: string;
  skills: string[];
  /** Profile interests, used for tag-based relevance alongside skills. */
  interests?: string[];
  learningTopics: string[];
  goals: { id: string; title: string; domain: Domain; tags: string[] }[];
  appliedCategories: OpportunityCategory[];
  savedOpportunityIds: string[];
  documents: ProfileDocument[];
  spendingProfile?: SpendingProfile;
  riskAppetite?: 'low' | 'medium' | 'high';
  notificationPrefs: NotificationPrefs;
}

export type ApplicationStatus = 'saved' | 'in-progress' | 'applied' | 'closed';

export interface SavedApplication {
  opportunityId: string;
  status: ApplicationStatus;
  updatedAt: string;
  appliedAt?: string;
  documentIds?: string[];
  note?: string;
}

export interface CourseProgress {
  courseId: string;
  percent: number;
  completed: boolean;
  completedAt?: string;
}

export interface LinkedInScopes {
  activity: boolean;
  posts: boolean;
  skills: boolean;
}

export interface LinkedInConnection {
  connected: boolean;
  mode: 'oauth' | 'simulated';
  connectedAt: string;
  profileName: string;
  headline: string;
}

export interface LinkedInSignals {
  topics: string[];
  skills: string[];
  recentPosts: string[];
  mode: 'oauth' | 'simulated';
}

export interface PrivacySettings {
  scopes: LinkedInScopes;
  communityDiscoverable: boolean;
}

export interface WorldNotification {
  id: string;
  title: string;
  body: string;
  kind: 'deadline' | 'match' | 'network';
  at: string;
  read?: boolean;
  href?: string;
}

export interface WorldActivityEntry {
  id: string;
  feature: 'opportunities' | 'network';
  text: string;
  at: string;
  href?: string;
}

export type WorldEvent =
  | {
      type: 'xp';
      amount: number;
      reason:
        | 'save'
        | 'apply'
        | 'course-complete'
        | 'event-register'
        | 'connect'
        | 'post-availability';
    }
  | { type: 'streak'; kind: 'activity' }
  | { type: 'skills:add'; skills: string[] }
  | { type: 'notification'; payload: WorldNotification }
  | { type: 'activity'; entry: WorldActivityEntry }
  | { type: 'stage:change'; stage: LifeStage };
