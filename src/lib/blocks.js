import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

function blockDocId(blockerId, targetId) {
  return `${blockerId}_${targetId}`;
}

/**
 * Returns the ids this user blocked and the ids that blocked this user.
 * Both directions are hidden so a block works both ways.
 */
export async function fetchBlockState(uid) {
  if (!uid) return { blocked: [], blockedBy: [] };
  const [outSnap, inSnap] = await Promise.all([
    getDocs(query(collection(db, "blocks"), where("blockerId", "==", uid))),
    getDocs(query(collection(db, "blocks"), where("blockedId", "==", uid))),
  ]);
  return {
    blocked: outSnap.docs.map((d) => d.data().blockedId).filter(Boolean),
    blockedBy: inSnap.docs.map((d) => d.data().blockerId).filter(Boolean),
    blockedPeople: outSnap.docs
      .map((d) => ({
        id: d.data().blockedId,
        name: d.data().targetName || d.data().blockedId,
      }))
      .filter((p) => Boolean(p.id)),
  };
}

export async function blockUser(blockerId, targetId, targetName = "") {
  await setDoc(doc(db, "blocks", blockDocId(blockerId, targetId)), {
    blockerId,
    blockedId: targetId,
    targetName,
    createdAt: new Date().toISOString(),
  });
}

export async function unblockUser(blockerId, targetId) {
  await deleteDoc(doc(db, "blocks", blockDocId(blockerId, targetId)));
}

export async function reportUser({
  reporterId,
  reporterEmail,
  targetId,
  targetName,
  reason,
  details,
}) {
  await addDoc(collection(db, "reports"), {
    reporterId,
    reporterEmail: reporterEmail || "",
    targetId,
    targetName: targetName || "",
    reason,
    details,
    status: "open",
    createdAt: new Date().toISOString(),
  });
}

export async function submitSupportRequest({ userId, email, category, subject, message }) {
  await addDoc(collection(db, "supportRequests"), {
    userId,
    email: email || "",
    category: category || "General Feedback",
    subject,
    message,
    status: "open",
    createdAt: new Date().toISOString(),
  });
}
