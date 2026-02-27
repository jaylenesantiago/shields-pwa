import { openDB, type DBSchema } from "idb";
import type { ServiceCallDraft } from "../features/serviceCalls/types";

interface AppDB extends DBSchema {
  serviceCallDrafts: {
    key: string;
    value: ServiceCallDraft;
    indexes: { "by-updatedAt": string };
  };
}

export const dbPromise = openDB<AppDB>("shields-pwa", 1, {
  upgrade(db) {
    const store = db.createObjectStore("serviceCallDrafts", { keyPath: "id" });
    store.createIndex("by-updatedAt", "updatedAt");
  },
});
