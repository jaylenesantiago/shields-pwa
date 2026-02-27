import type { ServiceCallDraft } from "../features/serviceCalls/types";
import { dbPromise } from "./db";

export async function upsertDraft(draft: ServiceCallDraft) {
  const db = await dbPromise;
  await db.put("serviceCallDrafts", draft);
}

export async function getDraft(id: string) {
  const db = await dbPromise;
  return db.get("serviceCallDrafts", id);
}

export async function listDraftsNewestFirst() {
  const db = await dbPromise;

  // Grab all drafts via the updatedAt index, then sort newest-first.
  const all = await db.getAllFromIndex("serviceCallDrafts", "by-updatedAt");
  all.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  return all;
}

export async function deleteDraft(id: string) {
  const existing = await getDraft(id);
  if (!existing) return;
  await upsertDraft({ ...(existing as any), status: "deleted", updatedAt: new Date().toISOString() } as any);
}
