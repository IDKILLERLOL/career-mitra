import { useEffect, useState } from "react";
import { collection, addDoc, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import AppShell from "../components/AppShell";

const OPPORTUNITIES = [
  {
    id: "opp-1",
    type: "Scholarships",
    title: "National Means-cum-Merit Scholarship",
    org: "Ministry of Education",
    deadline: "Rolling",
    stages: ["student"],
    match: "Matched to Student stage",
    url: "https://scholarships.gov.in/",
  },
  {
    id: "opp-2",
    type: "Internships & Jobs",
    title: "Frontend & React Engineering Intern",
    org: "Verified Tech Boards",
    deadline: "Open",
    stages: ["student", "young-pro"],
    match: "Matches web & engineering skills",
    url: "https://internshala.com/",
  },
  {
    id: "opp-3",
    type: "Courses",
    title: "NPTEL & Coursera Free Audit Tracks",
    org: "IIT / NPTEL",
    deadline: "Self-paced",
    stages: ["student", "young-pro", "adult"],
    match: "Free-first certified learning",
    url: "https://nptel.ac.in/",
  },
  {
    id: "opp-4",
    type: "Events",
    title: "National Student & Builder Hackathons",
    org: "Devfolio & Unstop",
    deadline: "Monthly",
    stages: ["student", "young-pro", "adult"],
    match: "Build projects & meet teammates",
    url: "https://devfolio.co/hackathons",
  },
];

const PEOPLE_DIRECTORY = [
  {
    id: "p-1",
    name: "Ananya Verma",
    role: "Senior Frontend Engineer",
    openTo: "Mentorship",
    domain: "React, Design Systems, Career transitions",
    reason: "Open to 15-min portfolio reviews for students & young pros",
  },
  {
    id: "p-2",
    name: "Vikram Nair",
    role: "Product Manager · FinTech",
    openTo: "Collaboration",
    domain: "Product, FinTech, Personal Finance",
    reason: "Looking for builders interested in financial literacy tools",
  },
  {
    id: "p-3",
    name: "Dr. Kavita Rao",
    role: "Academic Mentor · STEM",
    openTo: "Study Groups",
    domain: "Physics, Entrance Prep, Research",
    reason: "Hosts weekly doubt-clearing & study planning sessions",
  },
];

export default function WorldPage() {
  const { user, profile, showToast } = useAuth();
  const [tab, setTab] = useState("opportunities");
  const [oppFilter, setOppFilter] = useState("All");
  const [savedOpps, setSavedOpps] = useState({});
  const [intentQuery, setIntentQuery] = useState("");
  const [collabPost, setCollabPost] = useState("");
  const [collabPosts, setCollabPosts] = useState([]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(collection(db, "users", user.uid, "opportunities"));
        if (!active) return;
        const map = {};
        snap.docs.forEach((d) => {
          const data = d.data();
          if (data.oppId) map[data.oppId] = { docId: d.id, ...data };
        });
        setSavedOpps(map);
      } catch (err) {
        console.error(err);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const toggleSaveOpp = async (opp) => {
    if (!user) return;
    const existing = savedOpps[opp.id];
    try {
      if (existing) {
        await deleteDoc(doc(db, "users", user.uid, "opportunities", existing.docId));
        setSavedOpps((prev) => {
          const next = { ...prev };
          delete next[opp.id];
          return next;
        });
        showToast("Removed from saved.");
      } else {
        const payload = {
          oppId: opp.id,
          title: opp.title,
          status: "Saved",
          createdAt: new Date().toISOString(),
        };
        const ref = await addDoc(collection(db, "users", user.uid, "opportunities"), payload);
        setSavedOpps((prev) => ({ ...prev, [opp.id]: { docId: ref.id, ...payload } }));
        showToast("Saved to your opportunities!");
      }
    } catch {
      showToast("Could not update saved opportunities.", "error");
    }
  };

  const stageId = profile?.stage || "student";
  const visibleOpps = OPPORTUNITIES.filter((o) => {
    if (stageId === "adult" && o.type === "Scholarships") return false;
    if (oppFilter !== "All" && o.type !== oppFilter) return false;
    return true;
  });

  const qLower = intentQuery.trim().toLowerCase();
  const visiblePeople = qLower
    ? PEOPLE_DIRECTORY.filter(
        (p) =>
          p.name.toLowerCase().includes(qLower) ||
          p.role.toLowerCase().includes(qLower) ||
          p.domain.toLowerCase().includes(qLower) ||
          p.openTo.toLowerCase().includes(qLower)
      )
    : PEOPLE_DIRECTORY;

  return (
    <AppShell
      active="world"
      headerTitle="World"
      headerSubtitle="Opportunities matched to you and people who can move you forward"
    >
      <div className="flex gap-sm border-b cm-border pb-md">
        {[
          { id: "opportunities", label: "Opportunities", icon: "work" },
          { id: "people", label: "People & Network", icon: "group" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cm-btn !min-h-[44px] !py-sm !px-lg ${
              tab === t.id ? "cm-btn-primary" : "cm-btn-secondary"
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {t.icon}
            </span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "opportunities" ? (
        <div className="flex flex-col gap-xl">
          <div className="flex flex-wrap gap-sm">
            {["All", "Scholarships", "Internships & Jobs", "Courses", "Events"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOppFilter(f)}
                className={`cm-pill cursor-pointer ${
                  oppFilter === f ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]" : ""
                }`}
              >
                <span className="font-label text-label-md">{f}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
            {visibleOpps.map((opp) => {
              const isSaved = Boolean(savedOpps[opp.id]);
              return (
                <article key={opp.id} className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
                  <div className="flex items-center justify-between gap-sm">
                    <span className="cm-pill font-label text-label-sm">{opp.type}</span>
                    <span className="font-label text-label-sm cm-muted">{opp.deadline}</span>
                  </div>
                  <div>
                    <h2 className="font-headline text-headline-md font-bold cm-text">{opp.title}</h2>
                    <p className="font-body text-body-md cm-muted mt-xs">{opp.org}</p>
                  </div>
                  <p className="font-body text-body-md cm-success-ink flex items-center gap-xs">
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                      verified
                    </span>
                    <span>{opp.match}</span>
                  </p>
                  <div className="mt-auto pt-md border-t cm-border flex items-center justify-between gap-md">
                    <button
                      type="button"
                      onClick={() => toggleSaveOpp(opp)}
                      className={`cm-btn !min-h-[40px] !py-xs !px-md font-label text-label-md ${
                        isSaved ? "cm-btn-primary" : "cm-btn-secondary"
                      }`}
                    >
                      {isSaved ? "Saved" : "Save"}
                    </button>
                    <a
                      href={opp.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-label text-label-md cm-ink hover:underline"
                    >
                      Visit portal →
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-xl">
            <section className="cm-card p-2xl flex flex-col gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Find people by intent
              </h2>
              <input
                type="text"
                className="cm-input"
                placeholder='Try "React", "FinTech", "Mentorship", or "Physics"…'
                value={intentQuery}
                onChange={(e) => setIntentQuery(e.target.value)}
              />
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
              {visiblePeople.map((person) => (
                <article key={person.id} className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
                  <div className="flex items-start justify-between gap-sm">
                    <div>
                      <h3 className="font-headline text-headline-sm font-bold cm-text">
                        {person.name}
                      </h3>
                      <p className="font-body text-body-md cm-muted">{person.role}</p>
                    </div>
                    <span className="cm-pill font-label text-label-sm">{person.openTo}</span>
                  </div>
                  <p className="font-body text-body-md cm-text">{person.domain}</p>
                  <p className="font-body text-body-md cm-muted">{person.reason}</p>
                  <button
                    type="button"
                    onClick={() => showToast(`Connection request drafted for ${person.name}.`)}
                    className="cm-btn cm-btn-secondary mt-auto"
                  >
                    Reach out
                  </button>
                </article>
              ))}
            </div>
          </div>

          <aside className="flex flex-col gap-xl">
            <section className="cm-card p-2xl flex flex-col gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Collaboration board
              </h2>
              <p className="font-body text-body-md cm-muted">
                Share what you're building or looking for (study partner, co-founder, mentor).
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!collabPost.trim()) return;
                  setCollabPosts((prev) => [
                    {
                      id: Date.now(),
                      author: profile?.displayName || "You",
                      text: collabPost.trim(),
                    },
                    ...prev,
                  ]);
                  setCollabPost("");
                  showToast("Posted to collaboration board!");
                }}
                className="flex flex-col gap-sm"
              >
                <textarea
                  rows={2}
                  className="cm-input"
                  placeholder="e.g. Building a SaaS — looking for a frontend partner"
                  value={collabPost}
                  onChange={(e) => setCollabPost(e.target.value)}
                />
                <button type="submit" className="cm-btn cm-btn-primary">
                  Post availability
                </button>
              </form>
              {collabPosts.map((p) => (
                <div key={p.id} className="p-md rounded-sm cm-surface-2 border cm-border">
                  <p className="font-label text-label-sm cm-ink">{p.author}</p>
                  <p className="font-body text-body-md cm-text mt-xs">{p.text}</p>
                </div>
              ))}
            </section>

            <section className="cm-card p-lg flex flex-col gap-sm">
              <div className="flex items-center gap-sm">
                <span className="material-symbols-outlined text-headline-md cm-ink" aria-hidden="true">
                  lock
                </span>
                <p className="font-label text-label-lg cm-text">Privacy controls</p>
              </div>
              <p className="font-body text-body-md cm-muted">
                Your contacts and private profile fields are never shared without your permission.
              </p>
            </section>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
