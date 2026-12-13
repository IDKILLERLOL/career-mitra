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
  { value: "subject", label: "Subject A–Z" },
];

export default function AdminSupportPage() {
  const { showToast } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(collection(db, "supportRequests"));
        if (!active) return;
        setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch {
        showToast("Could not load support requests.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return requests
      .filter((r) => {
        if (status !== "all" && (r.status || "open") !== status) return false;
        if (!ql) return true;
        return [r.email, r.userId, r.category, r.subject, r.message]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(ql));
      })
      .sort((a, b) => {
        if (sort === "oldest") return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        if (sort === "subject") return String(a.subject || "").localeCompare(String(b.subject || ""));
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      });
  }, [requests, q, status, sort]);

  const { page, setPage, pageCount } = usePaged(filtered.length, PAGE_SIZE);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const setRequestStatus = async (request, nextStatus) => {
    setBusyId(request.id);
    try {
      await updateDoc(doc(db, "supportRequests", request.id), {
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      });
      setRequests((prev) =>
        prev.map((r) => (r.id === request.id ? { ...r, status: nextStatus } : r)),
      );
      showToast(`Request ${nextStatus}.`);
    } catch {
      showToast("Could not update request.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (request) => {
    if (confirmDeleteId !== request.id) {
      setConfirmDeleteId(request.id);
      return;
    }
    setBusyId(request.id);
    try {
      await deleteDoc(doc(db, "supportRequests", request.id));
      setRequests((prev) => prev.filter((r) => r.id !== request.id));
      setConfirmDeleteId(null);
      showToast("Support request deleted.");
    } catch (err) {
      console.error("Failed to delete support request:", err);
      showToast("Could not delete request.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      active="support"
      title="Support"
      subtitle="Triage help requests from members"
    >
      <AdminPanel
        title={`Support requests (${filtered.length}${
          filtered.length !== requests.length ? ` of ${requests.length}` : ""
        })`}
        description="Search by email, subject, or message."
      >
        <div className="flex flex-wrap items-center gap-sm">
          <SearchField
            value={q}
            onChange={(value) => {
              setQ(value);
              setPage(1);
            }}
            placeholder="Search email, subject or message…"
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
              { value: "open", label: "Open" },
              { value: "reviewed", label: "Reviewed" },
              { value: "resolved", label: "Resolved" },
            ]}
          />
          <SelectField label="Sort" value={sort} onChange={setSort} options={SORTS} />
        </div>

        {loading ? (
          <EmptyRow>Loading support requests…</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>
            {requests.length === 0 ? "No support requests yet." : "No requests match these filters."}
          </EmptyRow>
        ) : (
          <div className="flex flex-col gap-sm">
            {rows.map((request) => (
              <div
                key={request.id}
                className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-md">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-sm">
                      <p className="font-headline text-headline-sm font-bold cm-text">
                        {request.subject || "Support request"}
                      </p>
                      {request.category && (
                        <span className="cm-pill !py-0.5 !px-sm font-label text-label-sm cm-surface cm-muted">
                          {request.category}
                        </span>
                      )}
                      <StatusPill status={request.status || "open"} />
                    </div>
                    <p className="font-body text-body-md cm-muted mt-xs">
                      {request.email || request.userId || "Unknown member"} ·{" "}
                      {formatWhen(request.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-sm">
                    {request.email && (
                      <a
                        href={`mailto:${request.email}?subject=${encodeURIComponent(
                          `Re: ${request.subject || "Your CareerMitra request"}`,
                        )}`}
                        className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md"
                      >
                        Reply by email
                      </a>
                    )}
                    {request.status !== "resolved" && (
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => void setRequestStatus(request, "resolved")}
                        className="cm-btn cm-btn-primary !min-h-[36px] !py-xs !px-md"
                      >
                        Resolve
                      </button>
                    )}
                    {request.status === "open" && (
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => void setRequestStatus(request, "reviewed")}
                        className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md"
                      >
                        Mark reviewed
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === request.id}
                      onClick={() => void remove(request)}
                      className="cm-btn cm-btn-danger !min-h-[36px] !py-xs !px-md"
                    >
                      {confirmDeleteId === request.id ? "Confirm delete" : "Delete"}
                    </button>
                    {confirmDeleteId === request.id && (
                      <button
                        type="button"
                        disabled={busyId === request.id}
                        onClick={() => setConfirmDeleteId(null)}
                        className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                <p className="p-md rounded-sm cm-surface border cm-border font-body text-body-md cm-text whitespace-pre-wrap">
                  {request.message || "No message provided."}
                </p>
              </div>
            ))}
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
