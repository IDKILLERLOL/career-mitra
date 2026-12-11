/// <reference types="vite/client" />

declare module '*/lib/firebase.js' {
  export const auth: unknown;
  export const db: unknown;
  export function signInWithGoogle(): Promise<{ user: { uid: string; displayName: string | null; email: string | null } }>;
  export function signInWithGithub(): Promise<{ user: { uid: string; displayName: string | null; email: string | null } }>;
  export function signInWithLinkedIn(): Promise<{ user: { uid: string; displayName: string | null; email: string | null } }>;
}
