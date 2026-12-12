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
  { value: "reason", label: "Reason A–Z" },
];

const DECISIONS = [
  { value: "reviewed", label: "Mark reviewed" },
  { value: "resolved", label: "Resolve" },
  { value: "dismissed", label: "Dismiss" },
];

export default function AdminReportsPage() {
  const { showToast } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [reason, setReason] = useState("all");
  const [sort, setSort] = useState("newest");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(collection(db, "reports"));
        if (!active) return;
        setReports(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch {
        showToast("Could not load reports.", "error");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  const reasons = useMemo(() => {
    const set = new Set(reports.map((r) => r.reason).filter(Boolean));
    return [...set].sort();
  }, [reports]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (status !== "all" && (r.status || "open") !== status) return false;
        if (reason !== "all" && r.reason !== reason) return false;
        if (!ql) return true;
        return [r.reporterEmail, r.reporterId, r.targetName, r.targetId, r.reason, r.details]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(ql));
      })
      .sort((a, b) => {
        if (sort === "oldest") return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
        if (sort === "reason") return String(a.reason || "").localeCompare(String(b.reason || ""));
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      });
  }, [reports, q, status, reason, sort]);

  const { page, setPage, pageCount } = usePaged(filtered.length, PAGE_SIZE);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const decide = async (report, nextStatus) => {
    setBusyId(report.id);
    try {
      await updateDoc(doc(db, "reports", report.id), {
        status: nextStatus,
        reviewedAt: new Date().toISOString(),
      });
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r)),
      );
      showToast(`Report ${nextStatus}.`);
    } catch {
      showToast("Could not update report.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (report) => {
    if (!window.confirm("Delete this report? This cannot be undone.")) return;
    setBusyId(report.id);
    try {
      await deleteDoc(doc(db, "reports", report.id));
      setReports((prev) => prev.filter((r) => r.id !== report.id));
      showToast("Report deleted.");
    } catch {
      showToast("Could not delete report.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      active="reports"
      title="Reports"
      subtitle="Review reports submitted about members and take action"
    >
      <AdminPanel
        title={`Reports (${filtered.length}${filtered.length !== reports.length ? ` of ${reports.length}` : ""})`}
        description="Search by reporter, target, reason, or details."
      >
        <div className="flex flex-wrap items-center gap-sm">
          <SearchField
            value={q}
            onChange={(value) => {
              setQ(value);
              setPage(1);
            }}
            placeholder="Search reporter, target or details…"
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
              { value: "dismissed", label: "Dismissed" },
            ]}
          />
          <SelectField
            label="Reason"
            value={reason}
            onChange={(value) => {
              setReason(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All" },
              ...reasons.map((r) => ({ value: r, label: r })),
            ]}
          />
          <SelectField label="Sort" value={sort} onChange={setSort} options={SORTS} />
        </div>

        {loading ? (
          <EmptyRow>Loading reports…</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>
            {reports.length === 0 ? "No reports have been submitted." : "No reports match these filters."}
          </EmptyRow>
        ) : (
          <div className="flex flex-col gap-sm">
            {rows.map((report) => (
              <div
                key={report.id}
                className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-md">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-sm">
                      <p className="font-headline text-headline-sm font-bold cm-text">
                        {report.reason || "Report"}
                      </p>
                      <StatusPill status={report.status || "open"} />
                    </div>
                    <p className="font-body text-body-md cm-muted mt-xs">
                      About{" "}
                      <span className="cm-text font-bold">
                        {report.targetName || report.targetId || "unknown member"}
                      </span>
                      {report.reporterEmail ? ` · reported by ${report.reporterEmail}` : ""}
                    </p>
                    <p className="font-body text-label-sm cm-muted mt-xs">
                      Filed {formatWhen(report.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-sm">
                    {DECISIONS.filter((d) => d.value !== (report.status || "open")).map((decision) => (
                      <button
                        key={decision.value}
                        type="button"
                        disabled={busyId === report.id}
                        onClick={() => void decide(report, decision.value)}
                        className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md"
                      >
                        {decision.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={busyId === report.id}
                      onClick={() => void remove(report)}
                      className="cm-btn cm-btn-danger !min-h-[36px] !py-xs !px-md"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {report.details && (
                  <p className="p-md rounded-sm cm-surface border cm-border font-body text-body-md cm-text whitespace-pre-wrap">
                    {report.details}
                  </p>
                )}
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
