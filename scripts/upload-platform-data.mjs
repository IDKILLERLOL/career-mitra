import fs from "node:fs";
import path from "node:path";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const serviceAccount = JSON.parse(
  fs.readFileSync(path.resolve("secrets/serviceAccountKey.json"), "utf8")
);

initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();
const raw = JSON.parse(
  fs.readFileSync(path.resolve("../careermitra_platform_data.json"), "utf8")
);

const TARGET_COLLECTIONS = ["users", "courses", "opportunities", "goals", "topics", "transactions", "budgets"];
const buckets = Object.fromEntries(TARGET_COLLECTIONS.map((c) => [c, new Map()]));

const blockRe = /```json\s*([\s\S]*?)```/g;

for (const row of raw) {
  const text = row.enhanced_completion || "";
  let match;
  while ((match = blockRe.exec(text)) !== null) {
    try {
      const obj = JSON.parse(match[1]);
      if (!obj || typeof obj !== "object") continue;

      for (const col of TARGET_COLLECTIONS) {
        if (!Array.isArray(obj[col])) continue;
        for (const item of obj[col]) {
          if (!item || typeof item !== "object") continue;
          const key = (item.id || item.email || item.title || item.name || "").toString().trim();
          if (!key || buckets[col].has(key)) continue;

          const docId = key.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
          if (col === "users") {
            buckets[col].set(key, {
              docId,
              data: {
                displayName: String(item.displayName || item.name || "CareerMitra User").slice(0, 120),
                email: String(item.email || "").slice(0, 254),
                stage: ["student", "young-pro", "adult"].includes(item.stage) ? item.stage : "student",
                xp: Number.isInteger(item.xp) && item.xp >= 0 ? item.xp : 0,
                streak: Number.isInteger(item.streak) && item.streak >= 0 ? item.streak : 0,
                createdAt: String(item.createdAt || new Date().toISOString()).slice(0, 64),
                updatedAt: String(item.updatedAt || new Date().toISOString()).slice(0, 64),
              },
            });
          } else {
            buckets[col].set(key, { docId, data: item });
          }
        }
      }
    } catch {
      // skip invalid JSON blocks
    }
  }
}

for (const col of TARGET_COLLECTIONS) {
  const entries = Array.from(buckets[col].values());
  console.log(`${col}: ${entries.length} unique records`);
  const BATCH_SIZE = 400;
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = db.batch();
    const slice = entries.slice(i, i + BATCH_SIZE);
    for (const entry of slice) {
      batch.set(db.collection(col).doc(entry.docId), entry.data, { merge: true });
    }
    await batch.commit();
  }
  console.log(`Uploaded ${entries.length} -> ${col}/`);
}

console.log("All collections uploaded!");
process.exit(0);
