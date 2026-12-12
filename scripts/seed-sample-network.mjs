// Makes all existing sample user accounts public in Firestore, enriches their
// public profile fields without exposing sensitive data, and creates a
// realistic symmetric network of friend connections without duplicating accounts.
//
// Usage:
//   $env:SA_PATH="secrets/serviceAccountKey.json"
//   node scripts/seed-sample-network.mjs
import fs from "node:fs";
import path from "node:path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  buildSampleFriendships,
  enrichSampleUserFields,
  isExistingSampleUser,
} from "../src/lib/sampleNetworkHelper.js";

const saPath = process.env.SA_PATH || "secrets/serviceAccountKey.json";
if (!fs.existsSync(path.resolve(saPath))) {
  console.error(`Service account JSON not found at ${saPath}. Set SA_PATH or place it there.`);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(path.resolve(saPath), "utf8"));
initializeApp({ credential: cert(serviceAccount) });

const db = getFirestore();
const usersSnap = await db.collection("users").get();
const existingSamples = usersSnap.docs
  .map((d) => ({ id: d.id, data: d.data() }))
  .filter((u) => isExistingSampleUser(u.id, u.data));

console.log(`Found ${existingSamples.length} existing sample user(s) out of ${usersSnap.size} total users.`);

if (existingSamples.length === 0) {
  console.log("No sample user accounts found to update.");
  process.exit(0);
}

// Preserve any existing accepted friendships among sample users and merge with realistic connections
const existingFriendshipsSnap = await db.collection("friendships").get();
const sampleIdSet = new Set(existingSamples.map((u) => u.id));
const adj = new Map(existingSamples.map((u) => [u.id, new Set()]));

for (const docSnap of existingFriendshipsSnap.docs) {
  const f = docSnap.data();
  if (f.status === "accepted" && Array.isArray(f.users) && f.users.length === 2) {
    const [a, b] = f.users;
    if (sampleIdSet.has(a) && sampleIdSet.has(b) && a !== b) {
      adj.get(a).add(b);
      adj.get(b).add(a);
    }
  }
}

const { friendships, friendIdsByUid } = buildSampleFriendships(existingSamples.map((u) => u.id));
for (const [uid, ids] of Object.entries(friendIdsByUid)) {
  for (const fid of ids) {
    adj.get(uid)?.add(fid);
    adj.get(fid)?.add(uid);
  }
}

const batch = db.batch();
existingSamples.forEach((entry, idx) => {
  const { userPatch, peerProfile } = enrichSampleUserFields(entry.id, entry.data, idx);
  const friendIds = Array.from(adj.get(entry.id) || []);

  batch.set(db.collection("users").doc(entry.id), userPatch, { merge: true });
  batch.set(
    db.collection("peerProfiles").doc(entry.id),
    { ...peerProfile, friendIds },
    { merge: true }
  );
});

for (const f of friendships) {
  batch.set(db.collection("friendships").doc(f.id), f.data, { merge: true });
}

await batch.commit();
console.log(
  `Updated ${existingSamples.length} sample users/peerProfiles and ensured ${friendships.length} symmetric friendships.`
);
process.exit(0);
