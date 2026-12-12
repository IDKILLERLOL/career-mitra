export const STAGES = [
  {
    id: "student",
    label: "Student",
    blurb: "Syllabus, quizzes and scholarships in one place.",
    accentVar: "--stage-student",
    nav: ["home", "learn", "goals", "feed", "opportunities", "network", "finance"],
    detail: "Student",
  },
  {
    id: "young-pro",
    label: "Young Pro",
    blurb: "First job, first salary, first big decisions.",
    accentVar: "--stage-young-pro",
    nav: ["home", "learn", "goals", "feed", "opportunities", "network", "finance"],
    detail: "Young Pro",
  },
  {
    id: "adult",
    label: "Adult",
    blurb: "Long-term goals, money and people who open doors.",
    accentVar: "--stage-adult",
    nav: ["home", "learn", "goals", "feed", "opportunities", "network", "finance"],
    detail: "Adult",
  },
];

export const BUILT = ["home", "learn", "goals", "feed", "world", "opportunities", "network", "finance", "profile"];

export const NAV_META = {
  home: { label: "Home", icon: "home", href: "/app/dashboard" },
  learn: { label: "Learn", icon: "school", href: "/app/learn" },
  goals: { label: "Goals", icon: "flag", href: "/app/goals" },
  feed: { label: "Feed", icon: "dynamic_feed", href: "/app/feed" },
  world: { label: "World", icon: "public", href: "/app/world" },
  opportunities: { label: "Opportunities", icon: "work", href: "/opportunities" },
  network: { label: "Network", icon: "hub", href: "/network" },
  finance: { label: "Finance", icon: "payments", href: "/app/finance" },
  profile: { label: "Profile", icon: "person", href: "/app/profile" },
};

export function formatINR(value) {
  const n = Math.round(Number(value) || 0);
  const sign = n < 0 ? "-" : "";
  const s = Math.abs(n).toString();
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  const formatted = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
  return `${sign}₹${formatted}`;
}

export function getStage(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

export const PREDETERMINED_INTERESTS = [
  "Web Development",
  "AI & Machine Learning",
  "Data Science",
  "Finance & Investing",
  "Competitive Exams",
  "Product Design",
  "Cybersecurity",
  "Entrepreneurship",
  "Physics",
  "Biology",
];

export const ACCOUNT_TYPES = [
  { id: "learner", label: "Learner", desc: "Explore topics, track goals, and earn skills" },
  { id: "creator", label: "Course Creator", desc: "Submit courses for verification & publishing" },
  { id: "organizer", label: "Event Organizer", desc: "Host hackathons & events (verified)" },
];

export function emptyProfile() {
  return {
    displayName: "",
    email: "",
    photoURL: "",
    stage: "student",
    accountType: "learner",
    subRole: "",
    headline: "",
    education: "",
    experience: "",
    country: "",
    state: "",
    city: "",
    bio: "",
    interests: [],
    skills: [],
    xp: 0,
    streak: 0,
    lastActiveDate: "",
    theme: "light",
    communityDiscoverable: false,
  };
}

export function previewProfile() {
  return {
    ...emptyProfile(),
    displayName: "Guest",
  };
}

export function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function timeGreeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function relativeDate(value) {
  if (!value) return "Just now";
  const then = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(then.getTime())) return "Just now";

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfThen = new Date(then);
  startOfThen.setHours(0, 0, 0, 0);

  const days = Math.round((startOfToday - startOfThen) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const weeks = Math.round(days / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }
  return then.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
