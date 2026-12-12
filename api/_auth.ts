import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getAppCheck } from "firebase-admin/app-check";
import type { DecodedIdToken } from "firebase-admin/auth";

export class ApiAuthError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function adminApp() {
  if (getApps().length) return getApps()[0];
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_B64;
  if (!encoded) throw new ApiAuthError(503, "AUTH_NOT_CONFIGURED");

  let serviceAccount: Record<string, unknown>;
  try {
    serviceAccount = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  } catch {
    throw new ApiAuthError(503, "AUTH_NOT_CONFIGURED");
  }
  return initializeApp({ credential: cert(serviceAccount as never) });
}

interface AuthRequest {
  headers?: Record<string, string | string[] | undefined>;
}

function headerValue(req: AuthRequest, name: string): string | undefined {
  const raw = req.headers?.[name];
  return Array.isArray(raw) ? raw[0] : raw;
}

export async function requireUser(req: AuthRequest): Promise<DecodedIdToken> {
  adminApp();
  const header = headerValue(req, "authorization");
  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiAuthError(401, "UNAUTHENTICATED");
  }
  try {
    return await getAuth().verifyIdToken(header.slice(7));
  } catch {
    throw new ApiAuthError(401, "INVALID_TOKEN");
  }
}

export async function requireAppCheck(req: AuthRequest): Promise<void> {
  // Stays optional until App Check is fully rolled out in the console.
  if (process.env.REQUIRE_APP_CHECK !== "true") return;
  adminApp();
  const token = headerValue(req, "x-firebase-appcheck");
  if (!token) throw new ApiAuthError(401, "APP_CHECK_REQUIRED");
  try {
    await getAppCheck().verifyToken(token);
  } catch {
    throw new ApiAuthError(401, "INVALID_APP_CHECK");
  }
}

export async function guardApi(
  req: AuthRequest,
  res: { status: (code: number) => { json: (payload: unknown) => void } },
): Promise<DecodedIdToken | null> {
  try {
    const user = await requireUser(req);
    await requireAppCheck(req);
    return user;
  } catch (err) {
    const error =
      err instanceof ApiAuthError ? err : new ApiAuthError(401, "UNAUTHORIZED");
    const message =
      error.status === 503
        ? "Server auth is not configured. Add FIREBASE_SERVICE_ACCOUNT_B64."
        : "Sign in to use this feature.";
    res.status(error.status).json({ error: error.code, message });
    return null;
  }
}
