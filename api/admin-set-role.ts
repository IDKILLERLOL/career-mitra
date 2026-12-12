import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { ApiAuthError, requireUser } from "./_auth.js";

interface ApiRequestLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponseLike {
  status: (code: number) => { json: (payload: unknown) => void };
}

/**
 * Grants or revokes moderator access by setting a Firebase custom claim.
 * Custom claims are signed by Firebase and cannot be forged from the client,
 * unlike a user-writable Firestore field.
 *
 * Only a caller holding the `superAdmin` claim may use this endpoint.
 */
export default async function handler(req: ApiRequestLike, res: ApiResponseLike) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
    return;
  }

  let caller;
  try {
    caller = await requireUser(req);
  } catch (err) {
    const status = err instanceof ApiAuthError ? err.status : 401;
    res.status(status).json({ error: "UNAUTHORIZED" });
    return;
  }

  if (caller.superAdmin !== true) {
    res.status(403).json({ error: "FORBIDDEN" });
    return;
  }

  const body = (req.body ?? {}) as { uid?: unknown; admin?: unknown };
  const uid = typeof body.uid === "string" ? body.uid : "";
  if (!uid || uid.length > 128 || /[^A-Za-z0-9_-]/.test(uid)) {
    res.status(400).json({ error: "INVALID_UID" });
    return;
  }
  if (uid === caller.uid) {
    res.status(400).json({ error: "CANNOT_CHANGE_SELF" });
    return;
  }

  const admin = body.admin === true;

  try {
    const auth = getAuth();
    const target = await auth.getUser(uid);
    const claims: Record<string, unknown> = { ...(target.customClaims ?? {}) };
    if (admin) {
      claims.admin = true;
    } else {
      delete claims.admin;
    }
    await auth.setCustomUserClaims(uid, claims);

    // Mirror the flag for the admin list UI only. Authorization reads the
    // claim, never this field.
    await getFirestore().doc(`users/${uid}`).set({ isAdmin: admin }, { merge: true });

    res.status(200).json({ ok: true, admin });
  } catch {
    res.status(500).json({ error: "UPDATE_FAILED" });
  }
}
