import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDocs, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { auth } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import {
  buildSampleFriendships,
  enrichSampleUserFields,
  isExistingSampleUser,
} from "../../lib/sampleNetworkHelper";
import AdminShell from "../../components/AdminShell";
import Avatar from "../../components/Avatar";
import {
  AdminPanel,
  EmptyRow,
  PAGE_SIZE,
  Pagination,
  SearchField,
  SelectField,
  formatWhen,
  usePaged,
} from "./_ui";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name A–Z" },
  { value: "xp-high", label: "XP high → low" },
  { value: "xp-low", label: "XP low → high" },
];

function roleLabel(entry) {
  if (entry.isSuperAdmin) return "Super admin";
  if (entry.isAdmin) return "Admin";
  return "Member";
}

export default function AdminUsersPage() {
  const { isSuperAdmin, showToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [sort, setSort] = useState("newest");
  const [amount, setAmount] = useState(25);
  const [busyId, setBusyId] = useState(null);
  const [syncingSamples, setSyncingSamples] = useState(false);
  const [allFriendships, setAllFriendships] = useState([]);
  const [connectionsUser, setConnectionsUser] = useState(null);

  const syncSampleProfiles = async () => {
    setSyncingSamples(true);
    try {
      const [userSnap, friendshipSnap] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "friendships")).catch(() => null),
      ]);
      const sampleDocs = userSnap.docs
        .map((d) => ({ id: d.id, data: d.data() }))
        .filter((u) => isExistingSampleUser(u.id, u.data));

      if (sampleDocs.length === 0) {
        showToast("No sample user accounts found in Firestore.", "info");
        return;
      }

      const sampleIds = sampleDocs.map((u) => u.id);
      const sampleSet = new Set(sampleIds);
      const adj = new Map(sampleIds.map((id) => [id, new Set()]));

      if (friendshipSnap) {
        setAllFriendships(friendshipSnap.docs.map((fDoc) => ({ id: fDoc.id, ...fDoc.data() })));
        for (const fDoc of friendshipSnap.docs) {
          const f = fDoc.data();
          if (f.status === "accepted" && Array.isArray(f.users) && f.users.length === 2) {
            const [a, b] = f.users;
            if (sampleSet.has(a) && sampleSet.has(b) && a !== b) {
              adj.get(a)?.add(b);
              adj.get(b)?.add(a);
            }
          }
        }
      }

      const { friendships, friendIdsByUid } = buildSampleFriendships(sampleIds);
      for (const [uid, fids] of Object.entries(friendIdsByUid)) {
        for (const fid of fids) {
          adj.get(uid)?.add(fid);
          adj.get(fid)?.add(uid);
        }
      }

      const batch = writeBatch(db);
      sampleDocs.forEach((entry, idx) => {
        const { userPatch, peerProfile } = enrichSampleUserFields(entry.id, entry.data, idx);
        const friendIds = Array.from(adj.get(entry.id) || []);
        batch.set(doc(db, "users", entry.id), userPatch, { merge: true });
        batch.set(
          doc(db, "peerProfiles", entry.id),
          { ...peerProfile, friendIds },
          { merge: true },
        );
      });

      for (const f of friendships) {
        batch.set(doc(db, "friendships", f.id), f.data, { merge: true });
      }
      await batch.commit();

      showToast(
        `Published ${sampleDocs.length} sample profiles and ${friendships.length} symmetric connections!`,
      );
    } catch (err) {
      console.error("Failed to sync sample profiles:", err);
      showToast("Could not sync sample profiles. Deploy updated firestore.rules first.", "error");
    } finally {
      setSyncingSamples(false);
    }
  };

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
              name: data.displayName || data.email || "Unnamed member",
              email: data.email || "",
              xp: Number(data.xp) || 0,
              isAdmin: Boolean(data.isAdmin),
              isSuperAdmin: Boolean(data.isSuperAdmin),
              createdAt: data.createdAt || "",
              stage: data.stage || "",
              photoURL: data.photoURL || "",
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
      .filter((u) => {
        if (role === "admin" && !u.isAdmin) return false;
        if (role === "super" && !u.isSuperAdmin) return false;
        if (role === "member" && u.isAdmin) return false;
        if (!ql) return true;
        return [u.name, u.email].some((v) => v.toLowerCase().includes(ql));
      })
      .sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (sort === "xp-high") return b.xp - a.xp;
        if (sort === "xp-low") return a.xp - b.xp;
        return String(b.createdAt).localeCompare(String(a.createdAt));
      });
  }, [users, q, role, sort]);

  const { page, setPage, pageCount } = usePaged(filtered.length, PAGE_SIZE);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const adjustXp = async (entry, sign) => {
    const parsed = Math.floor(Number(amount));
    if (!Number.isFinite(parsed) || parsed < 1) {
      showToast("Enter a positive XP amount first.", "error");
      return;
    }
    const delta = Math.min(10000, parsed);
    const nextXp = Math.max(0, entry.xp + sign * delta);
    if (nextXp === entry.xp) {
      showToast("XP is already at zero.", "info");
      return;
    }
    setBusyId(entry.id);
    try {
      await updateDoc(doc(db, "users", entry.id), { xp: nextXp });
      setUsers((prev) => prev.map((u) => (u.id === entry.id ? { ...u, xp: nextXp } : u)));
      showToast(
        `${sign > 0 ? "Granted" : "Reduced"} ${Math.abs(nextXp - entry.xp)} XP ${
          sign > 0 ? "to" : "from"
        } ${entry.name}.`,
      );
    } catch {
      showToast("Could not update XP.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const deleteAccount = async (entry) => {
    if (!isSuperAdmin || entry.isSuperAdmin) return;
    const confirmed = window.confirm(`Delete ${entry.name}'s account permanently? This removes their profile and all saved data.`);
    if (!confirmed) return;
    const currentUser = auth.currentUser;
    if (!currentUser) {
      showToast("Please sign in again before deleting an account.", "error");
      return;
    }
    setBusyId(entry.id);
    try {
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/admin-delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ uid: entry.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || data.error || "DELETE_FAILED");
      setUsers((prev) => prev.filter((user) => user.id !== entry.id));
      showToast(`${entry.name}'s account was deleted.`);
    } catch (error) {
      console.error(error);
      showToast(error.message === "PROTECTED_ACCOUNT" ? "That protected account cannot be deleted." : "Could not delete the account.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      active="users"
      title="Users"
      subtitle="Search members, review activity, and adjust XP"
    >
      <AdminPanel
        title={`Users (${filtered.length}${filtered.length !== users.length ? ` of ${users.length}` : ""})`}
        description="Search by display name or email. XP can never drop below zero."
        actions={
          <div className="flex flex-wrap items-center gap-sm">
            <button
              type="button"
              disabled={syncingSamples}
              onClick={() => void syncSampleProfiles()}
              className="cm-btn cm-btn-secondary !min-h-[42px] !py-xs !px-md"
            >
              {syncingSamples ? "Syncing network…" : "Make sample profiles public"}
            </button>
            <label className="flex items-center gap-sm font-label text-label-sm cm-muted">
              <span className="whitespace-nowrap">XP amount</span>
              <input
                type="number"
                min={1}
                max={10000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-[96px] min-h-[42px] px-sm rounded-sm cm-surface border cm-border cm-text font-label text-label-sm"
              />
            </label>
          </div>
        }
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
          <SelectField
            label="Role"
            value={role}
            onChange={(value) => {
              setRole(value);
              setPage(1);
            }}
            options={[
              { value: "all", label: "All" },
              { value: "member", label: "Members" },
              { value: "admin", label: "Admins" },
              { value: "super", label: "Super admins" },
            ]}
          />
          <SelectField label="Sort" value={sort} onChange={setSort} options={SORTS} />
        </div>

        {loading ? (
          <EmptyRow>Loading users…</EmptyRow>
        ) : rows.length === 0 ? (
          <EmptyRow>
            {users.length === 0 ? "No users yet." : "No users match these filters."}
          </EmptyRow>
        ) : (
          <div className="flex flex-col gap-sm">
            {rows.map((entry) => (
              <div
                key={entry.id}
                className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-wrap items-center justify-between gap-md"
              >
                <div className="flex items-center gap-md min-w-0">
                  <Avatar profile={{ displayName: entry.name, photoURL: entry.photoURL }} sizeClass="w-11 h-11" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-sm">
                      <p className="font-headline text-headline-sm font-bold cm-text truncate">
                        {entry.name}
                      </p>
                      <span className="inline-flex items-center rounded-full border cm-border px-sm py-xs font-label text-label-sm cm-muted whitespace-nowrap">
                        {roleLabel(entry)}
                      </span>
                    </div>
                    <p className="font-body text-body-md cm-muted truncate">
                      {entry.email || "No email on file"}
                      {entry.stage ? ` · ${entry.stage}` : ""}
                    </p>
                    <p className="font-body text-label-sm cm-muted mt-xs">
                      Joined {formatWhen(entry.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-md">
                  <div className="text-right">
                    <p className="font-label text-label-sm cm-muted">XP</p>
                    <p className="font-headline text-headline-sm font-bold cm-text tabular-nums">
                      {entry.xp.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-sm">
                    <button
                      type="button"
                      disabled={busyId === entry.id}
                      onClick={() => void adjustXp(entry, 1)}
                      className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md"
                    >
                      Grant XP
                    </button>
                    <button
                      type="button"
                      disabled={busyId === entry.id || entry.xp <= 0}
                      onClick={() => void adjustXp(entry, -1)}
                      className="cm-btn cm-btn-danger !min-h-[36px] !py-xs !px-md"
                    >
                      Reduce XP
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectionsUser(entry)}
                      className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md"
                    >
                      Connections
                    </button>
                    {isSuperAdmin && !entry.isSuperAdmin && (
                      <button
                        type="button"
                        disabled={busyId === entry.id}
                        onClick={() => void deleteAccount(entry)}
                        className="cm-btn cm-btn-danger !min-h-[36px] !py-xs !px-md"
                      >
                        Delete account
                      </button>
                    )}
                  </div>
                </div>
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

        {!isSuperAdmin && (
          <p className="font-body text-label-sm cm-muted">
            Role changes require super admin access and are managed from the role console.
          </p>
        )}
      </AdminPanel>

      {connectionsUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-md">
          <div className="cm-card cm-shadow-2 max-w-lg w-full p-xl flex flex-col gap-md max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-sm">
              <h3 className="font-headline text-headline-sm font-bold cm-text">
                Connections — {connectionsUser.displayName || connectionsUser.email}
              </h3>
              <button
                type="button"
                onClick={() => setConnectionsUser(null)}
                className="cm-btn cm-btn-secondary !min-h-[32px] !px-sm"
              >
                Close
              </button>
            </div>
            {(() => {
              const userConns = allFriendships.filter(
                (f) => Array.isArray(f.users) && f.users.includes(connectionsUser.id),
              );
              const accepted = userConns.filter((f) => f.status === "accepted");
              const pastOrPending = userConns.filter((f) => f.status !== "accepted");
              const resolvePeer = (f) => {
                const otherId = f.users.find((id) => id !== connectionsUser.id);
                const peer = users.find((u) => u.id === otherId);
                return peer ? `${peer.displayName || "User"} (${peer.email || otherId})` : otherId;
              };
              return (
                <div className="flex flex-col gap-md">
                  <div>
                    <p className="font-label text-label-sm cm-text mb-xs">
                      Current Connections ({accepted.length})
                    </p>
                    {accepted.length === 0 ? (
                      <p className="font-body text-body-sm cm-muted">No active connections.</p>
                    ) : (
                      <ul className="flex flex-col gap-xs">
                        {accepted.map((f) => (
                          <li key={f.id} className="p-xs rounded-sm cm-surface-2 border cm-border font-body text-body-sm cm-text">
                            {resolvePeer(f)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <p className="font-label text-label-sm cm-text mb-xs">
                      Past / Pending Connections ({pastOrPending.length})
                    </p>
                    {pastOrPending.length === 0 ? (
                      <p className="font-body text-body-sm cm-muted">None.</p>
                    ) : (
                      <ul className="flex flex-col gap-xs">
                        {pastOrPending.map((f) => (
                          <li key={f.id} className="p-xs rounded-sm cm-surface-2 border cm-border font-body text-body-sm cm-muted">
                            {resolvePeer(f)} · <span className="cm-ink">{f.status}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
