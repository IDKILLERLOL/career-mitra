import type { Person } from '../../_shared/types';
import { apiAuthHeaders } from '../../../lib/apiAuth';

export interface FirebaseAuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  providerId?: string;
}

export async function signInWithProvider(
  provider: 'linkedin' | 'github' | 'google',
): Promise<{ ok: true; user: FirebaseAuthUser } | { ok: false; message: string }> {
  try {
    // Dynamically import existing lib/firebase.js (never modified)
    const fb = (await import('../../../../lib/firebase.js')) as {
      signInWithLinkedIn?: () => Promise<{ user: FirebaseAuthUser }>;
      signInWithGithub?: () => Promise<{ user: FirebaseAuthUser }>;
      signInWithGoogle?: () => Promise<{ user: FirebaseAuthUser }>;
    };

    const fn =
      provider === 'linkedin'
        ? fb.signInWithLinkedIn
        : provider === 'github'
          ? fb.signInWithGithub
          : fb.signInWithGoogle;

    if (!fn) {
      return { ok: false, message: `Firebase ${provider} sign-in helper not available.` };
    }
    const cred = await fn();
    return { ok: true, user: cred.user };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : `Unable to complete ${provider} OAuth sign-in. Check Firebase Auth provider config.`,
    };
  }
}

export async function discoverLivePeople(params: {
  intent: string;
  city?: string;
  skills?: string[];
}): Promise<
  | { ok: true; people: Person[] }
  | { ok: false; error: { code: string; message: string } }
> {
  try {
    const res = await fetch('/api/discover-people', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await apiAuthHeaders()) },
      body: JSON.stringify(params),
    });
    const payload = (await res.json()) as {
      people?: Person[];
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        error: {
          code: payload.error ?? 'API_ERROR',
          message: payload.message ?? `Request failed (${res.status})`,
        },
      };
    }
    return { ok: true, people: payload.people ?? [] };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach people discovery endpoint.',
      },
    };
  }
}
