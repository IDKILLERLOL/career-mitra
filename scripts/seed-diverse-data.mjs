import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const saPath = path.resolve(process.env.SA_PATH || 'secrets/serviceAccountKey.json');
const serviceAccount = JSON.parse(fs.readFileSync(saPath, 'utf8'));

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();
const now = new Date().toISOString();

const DIVERSE_USERS = [
  {
    id: 'sample_commerce_aarav',
    displayName: 'Aarav Mehta',
    email: 'aarav.mehta@sample.careermitra.in',
    stage: 'college',
    subRole: 'B.Com (Hons) · SRCC',
    headline: 'Aspiring Chartered Accountant & Equity Research Analyst',
    education: 'B.Com (Hons), Shri Ram College of Commerce',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    bio: 'Preparing for CA Intermediate while building financial models for mid-cap FMCG companies.',
    skills: ['Financial Modeling', 'Accounting', 'Excel', 'Equity Research', 'GST'],
    interests: ['Commerce', 'Finance', 'Investing', 'Chartered Accountancy', 'Markets'],
    xp: 840,
    streak: 9,
    publicGoals: [{ title: 'Clear CA Intermediate Group 1', category: 'Finance', progress: 65 }],
  },
  {
    id: 'sample_commerce_meera',
    displayName: 'Meera Nair',
    email: 'meera.nair@sample.careermitra.in',
    stage: 'professional',
    subRole: 'Product Marketing · FinTech',
    headline: 'MBA Finance & Marketing | Building Personal Finance Literacy',
    education: 'MBA, NMIMS Mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    bio: 'Helping young earners understand SIPs, index funds, and tax-saving instruments.',
    skills: ['Brand Strategy', 'Personal Finance', 'Market Research', 'SQL', 'Storytelling'],
    interests: ['Commerce', 'Marketing', 'Personal Finance', 'Mutual Funds', 'Startups'],
    xp: 1120,
    streak: 14,
    publicGoals: [{ title: 'Launch Financial Literacy Workshop Series', category: 'Career', progress: 80 }],
  },
  {
    id: 'sample_arts_kavya',
    displayName: 'Kavya Deshmukh',
    email: 'kavya.deshmukh@sample.careermitra.in',
    stage: 'college',
    subRole: 'B.Des Visual Communication',
    headline: 'UI/UX Designer & Illustrator | Exploring Editorial Design',
    education: 'B.Des, IDC School of Design, IIT Bombay',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    bio: 'Passionate about typography, museum curation, and accessible digital products.',
    skills: ['Figma', 'Illustration', 'Typography', 'Design Systems', 'User Research'],
    interests: ['Arts', 'Design', 'Fine Arts', 'Culture', 'Accessibility'],
    xp: 760,
    streak: 7,
    publicGoals: [{ title: 'Build 5-Case-Study Design Portfolio', category: 'Design', progress: 70 }],
  },
  {
    id: 'sample_arts_rohan',
    displayName: 'Rohan Chatterjee',
    email: 'rohan.chatterjee@sample.careermitra.in',
    stage: 'college',
    subRole: 'BA (Hons) English & Journalism',
    headline: 'Policy Researcher & Documentary Storyteller',
    education: 'BA (Hons) English, Jadavpur University',
    city: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
    bio: 'Writing long-form pieces on urban history, public policy, and independent cinema.',
    skills: ['Editorial Writing', 'Policy Analysis', 'Podcasting', 'Qualitative Research'],
    interests: ['Arts', 'Humanities', 'Journalism', 'Literature', 'Public Policy'],
    xp: 630,
    streak: 5,
    publicGoals: [{ title: 'Publish 3 Long-Form Policy Essays', category: 'Writing', progress: 50 }],
  },
  {
    id: 'sample_science_diya',
    displayName: 'Diya Krishnan',
    email: 'diya.krishnan@sample.careermitra.in',
    stage: 'college',
    subRole: 'B.Sc Biotechnology',
    headline: 'Undergraduate Researcher in Genomics & Bioinformatics',
    education: 'B.Sc (Hons) Biotechnology, University of Madras',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    bio: 'Exploring CRISPR applications and sustainable agriculture through computational biology.',
    skills: ['Bioinformatics', 'Python', 'PCR', 'Data Analysis', 'Scientific Writing'],
    interests: ['Science', 'Biotech', 'Genomics', 'Research', 'Sustainability'],
    xp: 910,
    streak: 11,
    publicGoals: [{ title: 'Submit Summer Research Fellowship Application', category: 'Research', progress: 75 }],
  },
  {
    id: 'sample_law_kabir',
    displayName: 'Kabir Malhotra',
    email: 'kabir.malhotra@sample.careermitra.in',
    stage: 'college',
    subRole: 'BA LL.B (Hons)',
    headline: 'Corporate Law & FinTech Regulation Enthusiast',
    education: 'BA LL.B (Hons), NLSIU Bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    bio: 'Moot court speaker interested in SEBI regulations, startup law, and IP.',
    skills: ['Legal Research', 'Contract Drafting', 'Moot Court', 'Regulatory Compliance'],
    interests: ['Law', 'Commerce', 'Policy', 'Startups', 'Debate'],
    xp: 690,
    streak: 6,
    publicGoals: [{ title: 'Win National Corporate Law Moot', category: 'Law', progress: 60 }],
  },
];

const DIVERSE_EVENTS = [
  {
    id: 'evt_commerce_fintech_summit',
    title: 'National Commerce & FinTech Case Challenge',
    description: 'Solve real-world corporate valuation, M&A, and digital banking cases with industry mentors.',
    category: 'Commerce',
    field: 'Commerce & Finance',
    mode: 'Hybrid',
    location: 'Mumbai & Online',
    date: '2027-01-18',
    organizerName: 'Indian Youth Finance Forum',
    status: 'verified',
    tags: ['commerce', 'finance', 'valuation', 'case-study', 'fintech'],
  },
  {
    id: 'evt_science_biotech_symposium',
    title: 'All-India Undergraduate Science & Biotech Symposium',
    description: 'Poster presentations, lab-to-market workshops, and keynote talks on genomics, clean energy, and physics.',
    category: 'Science',
    field: 'Science & Research',
    mode: 'Online',
    location: 'Virtual',
    date: '2027-01-25',
    organizerName: 'STEM Research Collective',
    status: 'verified',
    tags: ['science', 'biotech', 'research', 'physics', 'sustainability'],
  },
  {
    id: 'evt_arts_design_biennale',
    title: 'Young Creators Arts, Design & Storytelling Biennale',
    description: 'Portfolio reviews, typography clinics, documentary screenings, and humanities career panels.',
    category: 'Arts',
    field: 'Arts & Humanities',
    mode: 'In-Person',
    location: 'New Delhi',
    date: '2027-02-04',
    organizerName: 'Kala & Craft Guild',
    status: 'verified',
    tags: ['arts', 'design', 'writing', 'humanities', 'portfolio'],
  },
  {
    id: 'evt_investing_bootcamp',
    title: 'Student Wealth & Index Investing Bootcamp',
    description: 'Hands-on weekend workshop on compounding, asset allocation, tax planning, and avoiding finfluencer traps.',
    category: 'Finance',
    field: 'Personal Finance',
    mode: 'Online',
    location: 'Virtual',
    date: '2027-02-12',
    organizerName: 'CareerMitra Finance Club',
    status: 'verified',
    tags: ['finance', 'investing', 'sip', 'wealth', 'commerce'],
  },
];

const DIVERSE_OPPORTUNITIES = [
  {
    id: 'opp_schol_merit_india',
    title: 'National Merit-cum-Means Higher Education Scholarship',
    type: 'scholarship',
    category: 'Scholarship',
    provider: 'Ministry of Education / NSP',
    amount: 'Up to ₹1,20,000 / year',
    deadline: '2027-02-28',
    eligibility: 'Undergraduate & postgraduate students across Science, Commerce, and Arts with 75%+ marks.',
    description: 'Covers tuition, books, and living stipend for meritorious students from all academic streams.',
    tags: ['scholarship', 'education', 'science', 'commerce', 'arts', 'college', 'tuition'],
    url: 'https://scholarships.gov.in',
    status: 'verified',
  },
  {
    id: 'opp_schol_arts_fellowship',
    title: 'Young Artists & Humanities Research Fellowship',
    type: 'scholarship',
    category: 'Scholarship',
    provider: 'Sahitya & Kala Foundation',
    amount: '₹2,50,000 grant',
    deadline: '2027-03-15',
    eligibility: 'Students and early-career creators in Fine Arts, Design, Literature, Media, or Humanities.',
    description: 'Supports independent creative projects, exhibitions, portfolios, and archival research.',
    tags: ['scholarship', 'arts', 'design', 'writing', 'humanities', 'fellowship', 'portfolio'],
    url: 'https://careermitra.in/opportunities/arts-fellowship',
    status: 'verified',
  },
  {
    id: 'opp_schol_commerce_ca',
    title: 'Future Chartered & Finance Leaders Scholarship',
    type: 'scholarship',
    category: 'Scholarship',
    provider: 'ICAI & FinEd Trust',
    amount: '₹75,000 + Mentorship',
    deadline: '2027-02-20',
    eligibility: 'B.Com, BBA, Economics, and CA/CFA aspirants.',
    description: 'Exam fee waiver, study material grant, and 1-on-1 mentorship from practicing CAs and analysts.',
    tags: ['scholarship', 'commerce', 'finance', 'accounting', 'ca', 'cfa', 'economics'],
    url: 'https://careermitra.in/opportunities/commerce-scholarship',
    status: 'verified',
  },
  {
    id: 'opp_fin_nifty_sip',
    title: 'Zero-Commission Nifty 50 Index SIP Starter Plan',
    type: 'investment',
    category: 'Investment',
    provider: 'SEBI-Registered Direct Mutual Funds',
    amount: 'Start from ₹500 / month',
    deadline: 'Open Year-Round',
    eligibility: 'Any Indian resident 18+ with PAN & KYC.',
    description: 'Low-cost passive equity exposure (0.1%–0.2% expense ratio) ideal for long-term wealth & emergency-fund-plus goals.',
    tags: ['investment', 'finance', 'sip', 'mutual-funds', 'wealth', 'savings', 'commerce'],
    url: 'https://www.amfiindia.com',
    status: 'verified',
  },
  {
    id: 'opp_fin_ppf_sovereign',
    title: 'Public Provident Fund (PPF) & Sovereign Gold Bond',
    type: 'financial',
    category: 'Financial',
    provider: 'Government of India / RBI',
    amount: '7.1% tax-free (PPF)',
    deadline: 'Open Year-Round',
    eligibility: 'Indian residents building tax-free long-term savings.',
    description: 'EEE tax-exempt compounding for conservative wealth building, education corpus, and retirement goals.',
    tags: ['financial', 'investment', 'tax-saving', 'ppf', 'savings', 'wealth', 'gold'],
    url: 'https://www.rbi.org.in',
    status: 'verified',
  },
  {
    id: 'opp_fin_seed_microgrant',
    title: 'Student Founder & Creator Micro-Grant',
    type: 'financial',
    category: 'Financial',
    provider: 'Campus Ventures India',
    amount: '₹1,00,000 equity-free',
    deadline: '2027-03-30',
    eligibility: 'College students & recent grads building tech, commerce, or creative ventures.',
    description: 'Non-dilutive prototype funding for student startups, SaaS tools, and social enterprises.',
    tags: ['financial', 'startup', 'grant', 'investment', 'entrepreneurship', 'business'],
    url: 'https://careermitra.in/opportunities/microgrant',
    status: 'verified',
  },
];

async function run() {
  const batch = db.batch();

  for (const u of DIVERSE_USERS) {
    batch.set(
      db.collection('users').doc(u.id),
      {
        ...u,
        accountType: 'user',
        isSample: true,
        isAdmin: false,
        communityDiscoverable: true,
        onboardingComplete: true,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true },
    );

    const { email: _email, ...peerData } = u;
    batch.set(
      db.collection('peerProfiles').doc(u.id),
      {
        ...peerData,
        uid: u.id,
        isSample: true,
        communityDiscoverable: true,
        friendIds: [],
        updatedAt: now,
      },
      { merge: true },
    );
  }

  for (const evt of DIVERSE_EVENTS) {
    batch.set(
      db.collection('events').doc(evt.id),
      { ...evt, createdAt: now, updatedAt: now },
      { merge: true },
    );
  }

  for (const opp of DIVERSE_OPPORTUNITIES) {
    batch.set(
      db.collection('opportunities').doc(opp.id),
      { ...opp, createdAt: now, updatedAt: now },
      { merge: true },
    );
  }

  await batch.commit();
  console.log(
    `Seeded ${DIVERSE_USERS.length} diverse users/peerProfiles, ${DIVERSE_EVENTS.length} events, and ${DIVERSE_OPPORTUNITIES.length} opportunities.`,
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
