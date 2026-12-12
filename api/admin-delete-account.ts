import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { adminApp, guardApi } from "./_auth.js";
import { enforceRateLimit, type ApiRequest, type ApiResponse } from "./_geminiGrounding.js";

const PROTECTED_ADMIN_EMAIL = "i.doshi30@gmail.com";

async function deleteTree(ref: FirebaseFirestore.DocumentReference) {
  const subcollections = await ref.listCollections();
  for (const collection of subcollections) {
    const snapshot = await collection.get();
    for (const child of snapshot.docs) await deleteTree(child.ref);
  }
  await ref.delete();
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
    return;
  }
  const caller = await guardApi(req, res);
  if (!caller) return;
  if (caller.superAdmin !== true) {
    res.status(403).json({ error: "SUPER_ADMIN_REQUIRED" });
    return;
  }
  if (!(await enforceRateLimit(req, res, "admin-delete-account", 5, 10 * 60_000, caller.uid))) return;

  const body = (req.body ?? {}) as { uid?: unknown };
  const uid = typeof body.uid === "string" ? body.uid : "";
  if (!uid || uid.length > 128 || /[^A-Za-z0-9_-]/.test(uid)) {
    res.status(400).json({ error: "INVALID_UID" });
    return;
  }
  if (uid === caller.uid) {
    res.status(400).json({ error: "CANNOT_DELETE_SELF" });
    return;
  }

  try {
    const app = adminApp();
    const auth = getAuth(app);
    const target = await auth.getUser(uid);
    if (target.email?.toLowerCase() === PROTECTED_ADMIN_EMAIL) {
      res.status(403).json({ error: "PROTECTED_ACCOUNT" });
      return;
    }
    if (target.customClaims?.superAdmin === true) {
      res.status(403).json({ error: "PROTECTED_ACCOUNT" });
      return;
    }

    await deleteTree(getFirestore(app).doc(`users/${uid}`));
    await auth.deleteUser(uid);
    res.status(200).json({ ok: true, uid });
  } catch (error) {
    console.error("Failed to delete account:", error);
    res.status(500).json({ error: "DELETE_FAILED" });
  }
}
