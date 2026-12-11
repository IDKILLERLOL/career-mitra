// Bootstraps roles with Firebase custom claims.
//
// Usage:
//   $env:SA_PATH="C:\keys\careermitra-sa.json"
//   node scripts/set-claims.mjs you@example.com superAdmin
//   node scripts/set-claims.mjs moderator@example.com admin
//
// Pass "none" as the role to clear all claims.
import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const saPath = process.env.SA_PATH;
if (!saPath) {
  console.error("Set SA_PATH to the service-account JSON path.");
  process.exit(1);
}

const email = process.argv[2];
const role = process.argv[3] || "admin";
if (!email) {
  console.error("Usage: node scripts/set-claims.mjs <email> [admin|superAdmin|none]");
  process.exit(1);
}

initializeApp({ credential: cert(JSON.parse(readFileSync(saPath, "utf8"))) });

const auth = getAuth();
const user = await auth.getUserByEmail(email);

let claims = { ...(user.customClaims ?? {}) };
if (role === "none") {
  claims = {};
} else if (role === "admin" || role === "superAdmin") {
  claims[role] = true;
} else {
  console.error(`Unknown role "${role}". Use admin, superAdmin, or none.`);
  process.exit(1);
}

await auth.setCustomUserClaims(user.uid, claims);
console.log(`Set claims ${JSON.stringify(claims)} for ${email} (uid ${user.uid}).`);
console.log("The user must sign out and back in for the new token to take effect.");
