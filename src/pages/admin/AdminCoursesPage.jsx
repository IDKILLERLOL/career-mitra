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
  { value: "creator", label: "Creator A–Z" },
];

export default function AdminCoursesPage() {
  const { showToast } = useAuth();
  const [courses, setCourses] = useState([]);
  const [usersById, setUsersById] = useState({});
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [courseSnap, userSnap] = await Promise.all([
          getDocs(collection(db, "courses")),
          getDocs(collection(db, "users")),
        ]);
        if (!active) return;
        setCourses(courseSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setUsersById(Object.fromEntries(userSnap.docs.map((d) => [d.id, d.data()])));
      } catch {
        showToast("Could not load courses.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const categories = useMemo(() => {
    const set = new Set(courses.map((c) => c.category).filter(Boolean));
    return [...set].sort();
  }, [courses]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return courses
      .filter((c) => {
        if (status !== "all" && (c.status || "pending_verification") !== status) return false;
        if (category !== "all" && c.category !== category) return false;
        if (!ql) return true;
        const owner = usersById[c.creatorId] || {};
        return [c.title, c.category, c.creatorName, owner.displayName, owner.email]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(ql));
      })
      .sort((a, b) => {
        if (sort === "oldest") return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        if (sort === "title") return String(a.title || "").localeCompare(String(b.title || ""));
        if (sort === "creator") {
          const an = String(usersById[a.creatorId]?.displayName || a.creatorName || "");
          const bn = String(usersById[b.creatorId]?.displayName || b.creatorName || "");
          return an.localeCompare(bn);
        }
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      });
  }, [courses, usersById, q, status, category, sort]);

  const { page, setPage, pageCount } = usePaged(filtered.length, PAGE_SIZE);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const verify = async (course) => {
    setBusyId(course.id);
    try {
      await updateDoc(doc(db, "courses", course.id), { status: "verified" });
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, status: "verified" } : c)),
      );
      showToast("Course verified and published.");
    } catch {
      showToast("Could not verify course.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (course) => {
    if (!window.confirm(`Delete “${course.title}”? This cannot be undone.`)) return;
    setBusyId(course.id);
    try {
      await deleteDoc(doc(db, "courses", course.id));
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      showToast("Course deleted.");
    } catch {
      showToast("Could not delete course.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      active="courses"
      title="Courses"
      subtitle="Every submitted course — sort, filter, search, verify or delete"
    >
      <AdminPanel
        title={`Courses (${filtered.length}${filtered.length !== courses.length ? ` of ${courses.length}` : ""})`}
        description="Search by course title, creator name, or creator email."
      >
        <div className="flex flex-wrap items-center gap-sm">
          <SearchField
            value={q}
            onChange={(value) => {
              setQ(value);
              setPage(1);
            }}
            placeholder="Search course, creator name or email…"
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
            label="Category"
            value={category}
            onChange={(value) => {
              setCategory(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All" },
              ...categories.map((c) => ({ value: c, label: c })),
            ]}
          />
          <SelectField label="Sort" value={sort} onChange={setSort} options={SORTS} />
        </div>

        {loading ? (
          <EmptyRow>Loading courses…</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>
            {courses.length === 0 ? "No courses submitted yet." : "No courses match these filters."}
          </EmptyRow>
        ) : (
          <div className="flex flex-col gap-sm">
            {rows.map((course) => {
              const owner = usersById[course.creatorId] || {};
              return (
                <div
                  key={course.id}
                  className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-wrap items-start justify-between gap-md"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-sm">
                      <p className="font-headline text-headline-sm font-bold cm-text">{course.title}</p>
                      <StatusPill status={course.status || "pending_verification"} />
                    </div>
                    <p className="font-body text-body-md cm-muted mt-xs">
                      {course.category || "General"} · by{" "}
                      {course.creatorName || owner.displayName || "Unknown creator"}
                      {owner.email ? ` · ${owner.email}` : ""}
                    </p>
                    <p className="font-body text-label-sm cm-muted mt-xs">
                      Submitted {formatWhen(course.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-sm">
                    {course.status !== "verified" && (
                      <button
                        type="button"
                        disabled={busyId === course.id}
                        onClick={() => void verify(course)}
                        className="cm-btn cm-btn-primary !min-h-[38px] !py-xs !px-md"
                      >
                        Verify
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === course.id}
                      onClick={() => void remove(course)}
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
