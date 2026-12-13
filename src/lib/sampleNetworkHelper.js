/**
 * Shared helpers for identifying existing sample user records, enriching their
 * public profile metadata without exposing sensitive fields, and building
 * symmetric, deduplicated friend connections.
 */

export const SAMPLE_ENRICHMENT_PROFILES = [
  {
    subRole: "B.Tech Computer Science · Sample Student",
    headline: "Final-year CS undergrad exploring full-stack systems & open source",
    education: "B.Tech in Computer Science, Horizon Institute of Technology (2023–2027)",
    experience: "Summer Software Intern at Northstar Labs (2026) · Built campus study planner",
    bio: "Sample learner profile: Practising Data Structures, React, and backend APIs while mentoring juniors in web basics.",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    skills: ["TypeScript", "React", "Node.js", "Data Structures", "SQL"],
    interests: ["Web Development", "AI & Machine Learning", "Entrepreneurship"],
    publicGoals: [
      { title: "Build 3 full-stack TypeScript projects", category: "Career", progress: 65 },
      { title: "Master Graph & DP problem patterns", category: "Learning", progress: 50 },
    ],
  },
  {
    subRole: "B.Sc Data Science · Sample Student",
    headline: "Data science student researching applied ML & statistical modelling",
    education: "B.Sc in Data Science & Statistics, Meridian College (2024–2027)",
    experience: "Undergraduate Research Assistant · Civic transit delay analysis project",
    bio: "Sample learner profile: Turning messy public datasets into clear visual stories and learning PyTorch step by step.",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    skills: ["Python", "Pandas", "SQL", "Machine Learning", "Data Visualization"],
    interests: ["Data Science", "AI & Machine Learning", "Competitive Exams"],
    publicGoals: [
      { title: "Complete end-to-end Kaggle tabular pipeline", category: "Learning", progress: 75 },
      { title: "Publish 2 open notebooks on urban mobility", category: "Personal", progress: 40 },
    ],
  },
  {
    subRole: "Product Designer · Sample Young Pro",
    headline: "Early-career UX & design systems specialist focused on accessible apps",
    education: "B.Des in Interaction Design, Creativa School of Design (2020–2024)",
    experience: "Junior Product Designer at CivicFlow Studio (2024–Present) · 2 design system launches",
    bio: "Sample professional profile: Crafting calm, accessible interfaces for education and personal finance products.",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    skills: ["Figma", "Design Systems", "Accessibility", "User Research", "Prototyping"],
    interests: ["Product Design", "Web Development", "Finance & Investing"],
    publicGoals: [
      { title: "Ship WCAG AA component audit toolkit", category: "Career", progress: 80 },
      { title: "Build a 6-month emergency savings buffer", category: "Financial", progress: 55 },
    ],
  },
  {
    subRole: "Cloud & Backend Engineer · Sample Young Pro",
    headline: "Backend engineer building resilient APIs and learning Kubernetes",
    education: "B.E. in Information Technology, Deccan Engineering University (2019–2023)",
    experience: "Software Engineer at CloudBridge Systems (2023–Present) · Led API observability rollout",
    bio: "Sample professional profile: Enjoy simplifying distributed systems, mentoring first-year grads, and weekend trail running.",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    skills: ["Go", "Docker", "Kubernetes", "AWS", "PostgreSQL"],
    interests: ["Cybersecurity", "Web Development", "Entrepreneurship"],
    publicGoals: [
      { title: "Earn AWS Solutions Architect certification", category: "Career", progress: 60 },
      { title: "Mentor 3 students on backend fundamentals", category: "Personal", progress: 70 },
    ],
  },
  {
    subRole: "Pre-Med PCB Student · Sample Student",
    headline: "Class 12 PCB student preparing for medical entrance exams & biology olympiads",
    education: "Senior Secondary (PCB), Crescent Public Academy (2025–2027)",
    experience: "Peer study group coordinator for NCERT Biology & Organic Chemistry",
    bio: "Sample student profile: Breaking tough NCERT chapters into spaced-repetition flashcards and weekly mock tests.",
    city: "Lucknow",
    state: "Uttar Pradesh",
    country: "India",
    skills: ["Biology", "Organic Chemistry", "Physics Problem Solving", "Active Recall"],
    interests: ["Biology", "Physics", "Competitive Exams"],
    publicGoals: [
      { title: "Finish NCERT Human Physiology revision", category: "Learning", progress: 70 },
      { title: "Score 620+ in full-syllabus mock series", category: "Learning", progress: 45 },
    ],
  },
  {
    subRole: "Financial Analyst · Sample Adult",
    headline: "Personal finance educator & corporate treasury analyst",
    education: "M.Com in Finance, National Commerce Institute (2015–2017)",
    experience: "Senior Treasury Analyst at MetroGrid Infra (2019–Present) · 7 years in budgeting & risk",
    bio: "Sample mentor profile: Helping young earners understand tax planning, index investing, and debt-free goal budgeting.",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    skills: ["Financial Modelling", "Excel", "Tax Planning", "Budgeting", "Risk Analysis"],
    interests: ["Finance & Investing", "Entrepreneurship", "Data Science"],
    publicGoals: [
      { title: "Reach 35% annual savings milestone", category: "Financial", progress: 85 },
      { title: "Host 4 beginner budgeting workshops", category: "Personal", progress: 50 },
    ],
  },
  {
    subRole: "Cybersecurity Learner · Sample Student",
    headline: "Networking & application security enthusiast learning ethical testing",
    education: "BCA in Computer Applications, Sunrise Technical College (2024–2027)",
    experience: "Campus CTF club participant · Wrote lab notes on OWASP Top 10",
    bio: "Sample learner profile: Practising Linux fundamentals, HTTP security headers, and Python scripting.",
    city: "Jaipur",
    state: "Rajasthan",
    country: "India",
    skills: ["Linux", "Networking", "Python", "Web Security", "Git"],
    interests: ["Cybersecurity", "Web Development", "Competitive Exams"],
    publicGoals: [
      { title: "Complete 20 web security lab walkthroughs", category: "Learning", progress: 40 },
    ],
  },
  {
    subRole: "Biotech Research Associate · Sample Adult",
    headline: "Molecular biology researcher mentoring students on STEM scholarships",
    education: "M.Sc in Biotechnology, Central Life Sciences University (2016–2018)",
    experience: "Research Associate at BioNova Diagnostics (2018–Present)",
    bio: "Sample mentor profile: Advising undergraduates on research internships, SOP writing, and scholarship timelines.",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    skills: ["Molecular Biology", "Scientific Writing", "Bioinformatics", "R"],
    interests: ["Biology", "Data Science", "Physics"],
    publicGoals: [
      { title: "Publish bioinformatics reproducibility guide", category: "Career", progress: 55 },
    ],
  },
];

export function isExistingSampleUser(uid, data) {
  if (!data || typeof data !== "object") return false;
  if (data.isSample === true) return true;
  if (data.isAdmin || data.isSuperAdmin) return false;
  const email = String(data.email || "").toLowerCase();
  if (email === "i.doshi30@gmail.com") return false;
  if (
    email.includes("@example.") ||
    email.includes("@demo.") ||
    email.includes("@sample.") ||
    email.includes("careermitra.demo") ||
    email.includes("+sample")
  ) {
    return true;
  }
  // Users imported via scripts/upload-platform-data.mjs lack auth-lifecycle flags.
  if (!("onboardingComplete" in data) && !("lastActiveDate" in data)) {
    return true;
  }
  if (/^(user|sample|demo)[_-]/i.test(String(uid || ""))) {
    return true;
  }
  return false;
}

export function enrichSampleUserFields(uid, existingData = {}, index = 0) {
  const template = SAMPLE_ENRICHMENT_PROFILES[index % SAMPLE_ENRICHMENT_PROFILES.length];
  const now = new Date().toISOString();
  const displayName = String(existingData.displayName || existingData.name || `Sample Member ${index + 1}`).trim();
  const stage = ["student", "young-pro", "adult"].includes(existingData.stage)
    ? existingData.stage
    : "student";

  const skills =
    Array.isArray(existingData.skills) && existingData.skills.length > 0
      ? existingData.skills
      : template.skills;
  const interests =
    Array.isArray(existingData.interests) && existingData.interests.length > 0
      ? existingData.interests
      : template.interests;
  const publicGoals =
    Array.isArray(existingData.publicGoals) && existingData.publicGoals.length > 0
      ? existingData.publicGoals
      : template.publicGoals;

  const subRole = String(existingData.subRole || template.subRole).slice(0, 120);
  const headline = String(existingData.headline || template.headline).slice(0, 200);
  const education = String(existingData.education || template.education).slice(0, 300);
  const experience = String(existingData.experience || template.experience).slice(0, 1000);
  const bio = String(existingData.bio || template.bio).slice(0, 1000);
  const city = String(existingData.city || template.city).slice(0, 120);
  const state = String(existingData.state || template.state).slice(0, 120);
  const country = String(existingData.country || template.country).slice(0, 120);
  const xp = Number.isInteger(existingData.xp) && existingData.xp >= 0 ? existingData.xp : 120 + index * 45;
  const streak = Number.isInteger(existingData.streak) && existingData.streak >= 0 ? existingData.streak : (index % 7) + 2;

  return {
    userPatch: {
      displayName: displayName.slice(0, 120),
      stage,
      subRole,
      headline,
      education,
      experience,
      bio,
      city,
      state,
      country,
      skills: skills.slice(0, 50),
      interests: interests.slice(0, 50),
      xp,
      streak,
      communityDiscoverable: true,
      isSample: true,
      updatedAt: now,
    },
    peerProfile: {
      uid,
      displayName: displayName.slice(0, 120),
      photoURL: String(existingData.photoURL || "").startsWith("data:image/")
        ? String(existingData.photoURL).slice(0, 150000)
        : String(existingData.photoURL || "").slice(0, 2048),
      stage,
      subRole,
      headline,
      education,
      experience,
      bio,
      city,
      state,
      country,
      skills: skills.slice(0, 50),
      interests: interests.slice(0, 50),
      publicGoals: publicGoals.slice(0, 20),
      xp,
      streak,
      communityDiscoverable: true,
      isSample: true,
      updatedAt: now,
    },
  };
}

/**
 * Generates a realistic mixed social graph among ordered sample user IDs:
 * - Node 0 (hub): connected to several peers
 * - Middle nodes: connected to 1–3 peers
 * - Last node (when >= 4 users): 0 connections (isolated newcomer)
 * Guarantees symmetric, deduplicated adjacency lists and canonical friendship IDs.
 */
export function buildSampleFriendships(sampleIds) {
  const cleanIds = Array.from(new Set(sampleIds.filter(Boolean)));
  const adj = new Map(cleanIds.map((id) => [id, new Set()]));
  const pairs = [];

  if (cleanIds.length >= 2) {
    const addEdge = (a, b) => {
      if (!a || !b || a === b) return;
      if (adj.get(a).has(b)) return;
      adj.get(a).add(b);
      adj.get(b).add(a);
      const users = a < b ? [a, b] : [b, a];
      pairs.push({
        id: `${users[0]}_${users[1]}`,
        users,
        requesterId: a,
        recipientId: b,
      });
    };

    const connectableCount = cleanIds.length >= 4 ? cleanIds.length - 1 : cleanIds.length;
    // Hub user 0 connects to up to 3 peers
    for (let i = 1; i < Math.min(connectableCount, 4); i++) {
      addEdge(cleanIds[0], cleanIds[i]);
    }
    // Additional realistic 1-2 connections among middle peers
    for (let i = 1; i + 1 < connectableCount; i += 2) {
      addEdge(cleanIds[i], cleanIds[i + 1]);
    }
    if (connectableCount >= 5) {
      addEdge(cleanIds[2], cleanIds[4]);
    }
  }

  const now = new Date().toISOString();
  const friendships = pairs.map((p) => ({
    id: p.id,
    data: {
      users: p.users,
      requesterId: p.requesterId,
      recipientId: p.recipientId,
      status: "accepted",
      createdAt: now,
      updatedAt: now,
    },
  }));

  const friendIdsByUid = Object.fromEntries(
    cleanIds.map((id) => [id, Array.from(adj.get(id) || [])]),
  );

  return { friendships, friendIdsByUid };
}
