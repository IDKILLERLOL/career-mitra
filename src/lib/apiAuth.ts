import { getToken } from "firebase/app-check";
import { appCheck, auth } from "./firebase";

/**
 * Headers that prove the request comes from a signed-in user of this app.
 * The API endpoints verify these with the Firebase Admin SDK.
 */
export async function apiAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};

  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
  } catch {
    // Leave the request unauthenticated; the server will reject it clearly.
  }

  try {
    if (appCheck) {
      const { token } = await getToken(appCheck, false);
      if (token) headers["X-Firebase-AppCheck"] = token;
    }
  } catch {
    // App Check may be in monitoring mode; continue without the header.
  }

  return headers;
}
