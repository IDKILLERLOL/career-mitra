import { useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AdminShell from "../../components/AdminShell";
import {
  AdminPanel,
  EmptyRow,
  PAGE_SIZE,
  Pagination,
  SearchField,
  SelectField,
  StatusPill,
  formatWhen,
  usePaged,
} from "./_ui";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
  { value: "date", label: "Event date" },
];

export default function AdminOpportunitiesPage() {
  const { showToast } = useAuth();
  const [events, setEvents] = useState([]);
  const [usersById, setUsersById] = useState({});
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("newest");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [eventSnap, oppSnap, userSnap] = await Promise.all([
          getDocs(collection(db, "events")),
          getDocs(collection(db, "opportunities")),
          getDocs(collection(db, "users")),
        ]);
        if (!active) return;
        const merged = [
          ...eventSnap.docs.map((d) => ({ id: d.id, _col: "events", ...d.data() })),
          ...oppSnap.docs.map((d) => ({ id: d.id, _col: "opportunities", ...d.data() })),
        ];
        setEvents(merged);
        setUsersById(Object.fromEntries(userSnap.docs.map((d) => [d.id, d.data()])));
      } catch {
        showToast("Could not load opportunities.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const types = useMemo(() => {
    const set = new Set(events.map((e) => e.type).filter(Boolean));
    return [...set].sort();
  }, [events]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return events
      .filter((e) => {
        if (status !== "all" && (e.status || "pending_verification") !== status) return false;
        if (type !== "all" && e.type !== type) return false;
        if (!ql) return true;
        const owner = usersById[e.organizerId] || {};
        return [e.title, e.type, e.city, e.organizerName, owner.displayName, owner.email]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(ql));
      })
      .sort((a, b) => {
        if (sort === "oldest") return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        if (sort === "title") return String(a.title || "").localeCompare(String(b.title || ""));
        if (sort === "date") return String(a.date || "").localeCompare(String(b.date || ""));
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      });
  }, [events, usersById, q, status, type, sort]);

  const { page, setPage, pageCount } = usePaged(filtered.length, PAGE_SIZE);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const verify = async (event) => {
    setBusyId(event.id);
    const col = event._col || "events";
    try {
      await updateDoc(doc(db, col, event.id), { status: "verified" });
      setEvents((prev) => prev.map((e) => (e.id === event.id ? { ...e, status: "verified" } : e)));
      showToast("Opportunity verified and published.");
    } catch {
      showToast("Could not verify opportunity.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (event) => {
    if (!window.confirm(`Delete “${event.title}”? This cannot be undone.`)) return;
    setBusyId(event.id);
    const col = event._col || "events";
    try {
      await deleteDoc(doc(db, col, event.id));
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      showToast("Opportunity deleted.");
    } catch {
      showToast("Could not delete opportunity.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      active="opportunities"
      title="Opportunities"
      subtitle="Events and hackathons submitted by organizers"
    >
      <AdminPanel
        title={`Opportunities (${filtered.length}${filtered.length !== events.length ? ` of ${events.length}` : ""})`}
        description="Search by event title, organizer name, or organizer email."
      >
        <div className="flex flex-wrap items-center gap-sm">
          <SearchField
            value={q}
            onChange={(value) => {
              setQ(value);
              setPage(1);
            }}
            placeholder="Search event, organizer name or email…"
          />
          <SelectField
            label="Status"
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All" },
              { value: "pending_verification", label: "Pending" },
              { value: "verified", label: "Verified" },
            ]}
          />
          <SelectField
            label="Type"
            value={type}
            onChange={(value) => {
              setType(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All" },
              ...types.map((t) => ({ value: t, label: t })),
            ]}
          />
          <SelectField label="Sort" value={sort} onChange={setSort} options={SORTS} />
        </div>

        {loading ? (
          <EmptyRow>Loading opportunities…</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>
            {events.length === 0
              ? "No opportunities submitted yet."
              : "No opportunities match these filters."}
          </EmptyRow>
        ) : (
          <div className="flex flex-col gap-sm">
            {rows.map((event) => {
              const owner = usersById[event.organizerId] || {};
              return (
                <div
                  key={event.id}
                  className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-wrap items-start justify-between gap-md"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-sm">
                      <p className="font-headline text-headline-sm font-bold cm-text">{event.title}</p>
                      <StatusPill status={event.status || "pending_verification"} />
                    </div>
                    <p className="font-body text-body-md cm-muted mt-xs">
                      {event.type || "Event"} · {event.city || "Online"} · {event.date || "TBD"} · by{" "}
                      {event.organizerName || owner.displayName || "Unknown organizer"}
                      {owner.email ? ` · ${owner.email}` : ""}
                    </p>
                    <p className="font-body text-label-sm cm-muted mt-xs">
                      Submitted {formatWhen(event.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-sm">
                    {event.status !== "verified" && (
                      <button
                        type="button"
                        disabled={busyId === event.id}
                        onClick={() => void verify(event)}
                        className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md"
                      >
                        Verify
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === event.id}
                      onClick={() => void remove(event)}
                      className="cm-btn cm-btn-danger !min-h-[38px] !py-xs !px-md"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Pagination
          page={page}
          setPage={setPage}
          pageCount={pageCount}
          total={filtered.length}
          pageSize={PAGE_SIZE}
        />
      </AdminPanel>
    </AdminShell>
  );
}
