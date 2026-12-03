import { createStore, get, set, del, entries } from "idb-keyval";

export type PhotoBatch = { boxId: string; paths: string[]; images: Record<string, string>; uploaded: Record<string, string> };
let database: ReturnType<typeof createStore> | undefined;
const db = () => database ??= createStore("rozitta-photos-v1", "photos");
export const photoScope = (backend: string, token: string) => `${backend}|${token}|`;
const scope = (token: string) => photoScope(import.meta.env['VITE_SUPABASE_URL'], token);
export async function putPhotos(token: string, batch: PhotoBatch) { await set(scope(token) + batch.boxId, batch, db()); }
export async function removePhotos(token: string, boxId: string) { await del(scope(token) + boxId, db()); }
export async function listPhotos(token: string): Promise<PhotoBatch[]> {
  return (await entries<string, PhotoBatch>(db())).filter(([k]) => k.startsWith(scope(token))).map(([, v]) => v);
}
export async function getPhotos(token: string, boxId: string) { return get<PhotoBatch>(scope(token) + boxId, db()); }
export async function clearLocalPhotos(token: string) {
  await Promise.all((await listPhotos(token)).map((b) => removePhotos(token, b.boxId)));
}
export const automaticPhotos = () => localStorage.getItem("rozitta-auto-photos") === "yes";