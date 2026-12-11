import { useEffect, useState } from "react";
import { collection, getDocs, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import AppShell from "../components/AppShell";

export default function AdminPage() {
  const { user, showToast } = useAuth();
  const [courses, setCourses] = useState([]);
  const [events, setEvents] = useState([]);
  const [users, setUsers] = useState([]);
  const [xpAmount, setXpAmount] = useState(50);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cSnap, eSnap, uSnap] = await Promise.all([
          getDocs(collection(db, "courses")),
          getDocs(collection(db, "events")),
          getDocs(collection(db, "users")),
        ]);
        if (!active) return;
        setCourses(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setEvents(eSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setUsers(uSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
        showToast("Could not load admin data.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const verifyItem = async (col, id, setter) => {
    try {
      await updateDoc(doc(db, col, id), { status: "verified" });
      setter((prev) => prev.map((x) => (x.id === id ? { ...x, status: "verified" } : x)));
      showToast("Verified & published!");
    } catch {
      showToast("Failed to verify.", "error");
    }
  };

  const deleteItem = async (col, id, setter) => {
    try {
      await deleteDoc(doc(db, col, id));
      setter((prev) => prev.filter((x) => x.id !== id));
      showToast("Removed.");
    } catch {
      showToast("Failed to remove.", "error");
    }
  };

  const grantXp = async (u) => {
    const amt = Math.max(1, Number(xpAmount) || 50);
    const nextXp = (u.xp || 0) + amt;
    try {
      await updateDoc(doc(db, "users", u.id), { xp: nextXp });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, xp: nextXp } : x)));
      showToast(`Granted +${amt} XP to ${u.displayName || u.email}!`);
    } catch {
      showToast("Could not grant XP.", "error");
    }
  };

  const canManageAdmins = user?.email?.toLowerCase() === "i.doshi30@gmail.com";
  const toggleAdmin = async (u) => {
    if (!canManageAdmins || u.email?.toLowerCase() === "i.doshi30@gmail.com") return;
    const next = !u.isAdmin;
    try {
      await updateDoc(doc(db, "users", u.id), { isAdmin: next });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, isAdmin: next } : x)));
      showToast(next ? "Admin access granted." : "Admin access removed.");
    } catch {
      showToast("Could not update admin access.", "error");
    }
  };

  return (
    <AppShell
      active="admin"
      headerTitle="Admin"
      headerSubtitle="Verify submitted courses & events and grant XP"
    >
      {loading ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">Loading…</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2xl">
          {/* Events Verification */}
          <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">
              Events &amp; Hackathons ({events.length})
            </h2>
            {events.length === 0 ? (
              <p className="font-body text-body-md cm-muted">No events submitted yet.</p>
            ) : (
              <div className="flex flex-col gap-sm">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-wrap items-center justify-between gap-md"
                  >
                    <div>
                      <p className="font-headline text-headline-sm font-bold cm-text">{ev.title}</p>
                      <p className="font-body text-body-md cm-muted">
                        {ev.type} · {ev.city} · {ev.date} ·{" "}
                        <strong>{ev.status === "verified" ? "Verified" : "Pending"}</strong>
                      </p>
                    </div>
                    <div className="flex gap-sm">
                      {ev.status !== "verified" && (
                        <button
                          type="button"
                          onClick={() => verifyItem("events", ev.id, setEvents)}
                          className="cm-btn cm-btn-primary !min-h-[40px] !py-xs !px-md"
                        >
                          Verify
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteItem("events", ev.id, setEvents)}
                        className="cm-btn cm-btn-danger !min-h-[40px] !py-xs !px-md"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Courses Verification */}
          <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">
              Courses ({courses.length})
            </h2>
            {courses.length === 0 ? (
              <p className="font-body text-body-md cm-muted">No courses submitted yet.</p>
            ) : (
              <div className="flex flex-col gap-sm">
                {courses.map((c) => (
                  <div
                    key={c.id}
                    className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-wrap items-center justify-between gap-md"
                  >
                    <div>
                      <p className="font-headline text-headline-sm font-bold cm-text">{c.title}</p>
                      <p className="font-body text-body-md cm-muted">
                        {c.category} · by {c.creatorName} ·{" "}
                        <strong>{c.status === "verified" ? "Verified" : "Pending"}</strong>
                      </p>
                    </div>
                    <div className="flex gap-sm">
                      {c.status !== "verified" && (
                        <button
                          type="button"
                          onClick={() => verifyItem("courses", c.id, setCourses)}
                          className="cm-btn cm-btn-primary !min-h-[40px] !py-xs !px-md"
                        >
                          Verify
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteItem("courses", c.id, setCourses)}
                        className="cm-btn cm-btn-danger !min-h-[40px] !py-xs !px-md"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Grant XP */}
          <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">Grant XP</h2>
              <div className="flex items-center gap-sm">
                <label className="font-label text-label-md cm-muted" htmlFor="xp-amt">
                  Amount:
                </label>
                <input
                  id="xp-amt"
                  type="number"
                  min="1"
                  className="cm-input !w-28 !min-h-[40px]"
                  value={xpAmount}
                  onChange={(e) => setXpAmount(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-sm">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="p-md rounded-sm cm-surface-2 border cm-border flex flex-wrap items-center justify-between gap-md"
                >
                  <div>
                    <p className="font-label text-label-lg cm-text">
                      {u.displayName || "Unnamed"}
                    </p>
                    <p className="font-body text-body-md cm-muted">
                      {u.email} · <span className="font-mono font-bold cm-ink">{u.xp || 0} XP</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => grantXp(u)}
                    className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md"
                  >
                    +{xpAmount} XP
                  </button>
                  {canManageAdmins && (
                    <button
                      type="button"
                      disabled={u.email?.toLowerCase() === "i.doshi30@gmail.com"}
                      onClick={() => toggleAdmin(u)}
                      className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md"
                    >
                      {u.email?.toLowerCase() === "i.doshi30@gmail.com" ? "Owner admin" : u.isAdmin ? "Remove admin" : "Make admin"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
