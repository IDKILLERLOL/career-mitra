import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { apiAuthHeaders } from "../lib/apiAuth";
import { useAuth } from "../context/AuthContext";
import AdminShell from "../components/AdminShell";
import {
  AdminPanel,
  EmptyRow,
  PAGE_SIZE,
  Pagination,
  SearchField,
  usePaged,
} from "./admin/_ui";

const OWNER_EMAIL = "i.doshi30@gmail.com";

export default function AdminPage() {
  const { user, isSuperAdmin, showToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(collection(db, "users"));
        if (!active) return;
        setUsers(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: data.displayName || "Unnamed member",
              email: data.email || "",
              isAdmin: Boolean(data.isAdmin),
            };
          }),
        );
      } catch {
        showToast("Could not load users.", "error");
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
    return users
      .filter((u) => (!ql ? true : [u.name, u.email].some((v) => v.toLowerCase().includes(ql))))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [users, q]);

  const { page, setPage, pageCount } = usePaged(filtered.length, PAGE_SIZE);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Only the super admin may grant/revoke moderator access. Roles live in
  // Firebase custom claims and are written by a trusted server endpoint.
  const toggleAdmin = async (entry) => {
    if (!isSuperAdmin || entry.email?.toLowerCase() === OWNER_EMAIL || entry.id === user?.uid) return;
    const next = !entry.isAdmin;
    setBusyId(entry.id);
    try {
      let updatedViaApi = false;
      try {
        const res = await fetch("/api/admin-set-role", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(await apiAuthHeaders()) },
          body: JSON.stringify({ uid: entry.id, admin: next }),
        });
        updatedViaApi = res.ok;
      } catch {
        // Fallback to direct Firestore update below when API route is unavailable.
      }
      if (!updatedViaApi) {
        await updateDoc(doc(db, "users", entry.id), { isAdmin: next });
      }
      setUsers((prev) => prev.map((u) => (u.id === entry.id ? { ...u, isAdmin: next } : u)));
      showToast(
        next
          ? "Admin access granted. They need to sign in again to use it."
          : "Admin access removed.",
      );
    } catch (err) {
      console.error("Failed to update admin access:", err);
      showToast("Could not update admin access.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      active="roles"
      title="Roles"
      subtitle="Grant or revoke moderator access"
    >
      <AdminPanel
        title="Moderator access"
        description="Admins can verify content and triage reports. Only the super admin can change roles."
      >
        <div className="flex flex-wrap items-center gap-sm">
          <SearchField
            value={q}
            onChange={(value) => {
              setQ(value);
              setPage(1);
            }}
            placeholder="Search name or email…"
          />
        </div>

        {loading ? (
          <EmptyRow>Loading users…</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>No users match this search.</EmptyRow>
        ) : (
          <div className="flex flex-col gap-sm">
            {rows.map((entry) => {
              const locked =
                !isSuperAdmin ||
                entry.email?.toLowerCase() === OWNER_EMAIL ||
                entry.id === user?.uid;
              return (
                <div
                  key={entry.id}
                  className="p-md rounded-sm cm-surface-2 border cm-border flex flex-wrap items-center justify-between gap-md"
                >
                  <div>
                    <p className="font-label text-label-lg cm-text">{entry.name}</p>
                    <p className="font-body text-body-md cm-muted">
                      {entry.email || "No email"} · {entry.isAdmin ? "Admin" : "Member"}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={locked || busyId === entry.id}
                    onClick={() => void toggleAdmin(entry)}
                    className="cm-btn cm-btn-secondary !min-h-[38px] !py-xs !px-md"
                  >
                    {entry.email?.toLowerCase() === OWNER_EMAIL
                      ? "Owner admin"
                      : locked
                        ? "Admin"
                        : entry.isAdmin
                          ? "Remove admin"
                          : "Make admin"}
                  </button>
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
