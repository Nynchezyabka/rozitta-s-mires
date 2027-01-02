/** Data access straight from the browser via token-checked database functions (works on any static hosting). */
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { BoxConflictError, requireRevision } from "./box-conflict";
import { assertOnline, offlineResources, readOffline } from "./offline-store";
import { getPhotos, listPhotos, putPhotos, removePhotos, automaticPhotos } from "./local-photos";
import { storageImage } from "./storage-image";
import { missingFunction, missingSaveFunction, UPDATE_DATABASE, UPDATE_STORAGE } from "./save-error";

/** Storage access scoped to one household: the token header is checked by storage policies. */
const storages: Record<string, ReturnType<typeof createClient>> = {};
function photos(token: string) {
  storages[token] ??= createClient(import.meta.env['VITE_SUPABASE_URL'], import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'], {
    auth: { persistSession: false, autoRefreshToken: false, storageKey: `kh-${token.slice(0, 6)}` },
    global: { headers: { "x-household-token": token }, fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(30000) }) },
  });
  return storages[token].storage.from("photos");
}
const hids: Record<string, string> = {};

type Tok = { token: string };
type ItemIn = { name: string; kind?: string; author?: string | null; needs_review?: boolean; category?: string | null; for_sale?: boolean };

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const token = args['_token'];
  if (offlineResources.includes(fn) && typeof token === "string") return readOffline(token, fn, () => rpcRequest<T>(fn, args));
  assertOnline();
  return rpcRequest<T>(fn, args);
}

async function rpcRequest<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const request = (supabase.rpc as unknown as (f: string, a: unknown) => { abortSignal: (s: AbortSignal) => PromiseLike<{ data: T; error: { message: string } | null }> })(fn, args);
  const { data, error } = await request.abortSignal(AbortSignal.timeout(30000));
  if (error) {
    console.error(`[база] ${fn}:`, error);
    const m = error.message ?? "";
    if (missingSaveFunction(m)) throw new Error(UPDATE_STORAGE);
    if (missingFunction(m)) throw new Error(UPDATE_DATABASE);
    if (m.includes("BOX_CONFLICT")) throw new BoxConflictError();
    if (/failed to fetch|networkerror|load failed|network request failed|fetch/i.test(m)) throw new Error("Не получилось — проверьте интернет");
    if (m.includes("Дом")) throw new Error(m);
    throw new Error(`Розитта не смогла записать в свиток: ${m.slice(0, 120) || "ошибка базы"}`);
  }
  return data;
}

export type HouseholdData = {
  household: { id: string; name: string };
  groups: { id: string; name: string; color: string; icon: string; position: number }[];
  boxes: { id: string; number: number; revision?: number; group_id: string | null; photo_path: string | null; photo_url: string | null; photo_paths: string[]; photo_urls: string[]; photo_url_by_path?: Record<string, string>; note: string | null; decide_by: string | null; kid_size: string | null; kid_season: string | null; location: string | null; created_at: string; for_sale?: boolean }[];
  notes: { id: string; title: string; body: string; updated_at: string }[];
  items: { id: string; box_id: string; name: string; kind: string; author: string | null; needs_review: boolean; category: string | null; for_sale?: boolean }[];
};

export async function createHousehold({ data }: { data: { name: string } }) {
  return { token: await rpc<string>("k_create_household", { _name: data.name }) };
}

export async function getHousehold({ data }: { data: Tok }): Promise<HouseholdData> {
  const r = await rpc<Omit<HouseholdData, "boxes"> & { boxes: Omit<HouseholdData["boxes"][number], "photo_url" | "photo_urls">[] }>("k_get", { _token: data.token });
  hids[data.token] = r.household.id;
  for (const b of r.boxes) b.photo_paths = b.photo_paths?.length ? b.photo_paths : b.photo_path ? [b.photo_path] : [];
  const paths = [...new Set(r.boxes.flatMap((b) => b.photo_paths))];
  const urls: Record<string, string> = {};
  if (paths.length && navigator.onLine) {
    const { data: signed } = await photos(data.token).createSignedUrls(paths, 60 * 60 * 6).catch(() => ({ data: null }));
    for (const x of signed ?? []) if (x.path && x.signedUrl) urls[x.path] = x.signedUrl;
  }
  const local = await listPhotos(data.token).catch(() => []);
  return { ...r, notes: r.notes ?? [], boxes: r.boxes.map((b) => {
    const pending = local.find((x) => x.boxId === b.id);
    if (pending) { b.photo_paths = pending.paths; Object.assign(urls, pending.images); }
    const photo_urls = b.photo_paths.map((p) => urls[p]).filter((u): u is string => !!u);
    return { ...b, photo_url: urls[b.photo_paths[0] ?? ""] ?? null, photo_urls, photo_url_by_path: Object.fromEntries(b.photo_paths.map((p) => [p, urls[p] ?? ""])) };
  }) };
}

export async function renameHousehold({ data }: { data: Tok & { name: string } }) {
  await rpc("k_rename", { _token: data.token, _name: data.name });
  return { ok: true };
}

export async function getAddress({ data }: { data: Tok }) {
  return (await rpc<string | null>("k_address", { _token: data.token })) ?? "";
}

export async function setAddress({ data }: { data: Tok & { address: string } }) {
  await rpc("k_set_address", { _token: data.token, _address: data.address });
  return { ok: true };
}

export async function saveGroup({ data }: { data: Tok & { id?: string; name: string; color: string; icon: string; position?: number } }) {
  await rpc("k_save_group", { _token: data.token, _id: data.id ?? null, _name: data.name, _color: data.color, _icon: data.icon, _position: data.position ?? null });
  return { ok: true };
}

export async function deleteGroup({ data }: { data: Tok & { id: string } }) {
  await rpc("k_delete_group", { _token: data.token, _id: data.id });
  return { ok: true };
}

/** Keep in step with the LIMIT in k_save_box (drizzle migration and both installation SQL files). */
export const MAX_PHOTOS = 10;
/** Databases that have not run the update keep only this many photos. */
const OLD_PHOTO_CAP = 5;

async function uploadPhoto(token: string, dataUrl: string, existingPath?: string) {
  assertOnline();
  const blob = await (await fetch(dataUrl)).blob();
  const hid = hids[token] ?? (await getHousehold({ data: { token } })).household.id;
  const path = existingPath ?? `${hid}/${crypto.randomUUID()}.jpg`;
  const up = await photos(token).upload(path, blob, { contentType: "image/jpeg" });
  if (up.error && !(existingPath && /already exists|duplicate/i.test(up.error.message))) throw new Error(`Не удалось отправить фото в облако: ${up.error.message}. Локальная копия остаётся на устройстве.`);
  return path;
}

/** photos: full ordered list (data: URLs = new, others = existing storage paths), first is the cover. Omit to keep photos as is. */
export async function saveBox({ data }: { data: Tok & { id?: string; revision?: number | undefined; number?: number; restore?: boolean; group_id: string | null; note?: string; decide_by?: string | null; kid_size?: string | null; kid_season?: string | null; location?: string | null; for_sale?: boolean; photo?: string | null; photos?: string[]; items: ItemIn[] } }) {
  assertOnline();
  const revision = requireRevision(data.id, data.restore, data.revision);
  const list = data.photos ?? (data.photo ? [data.photo] : undefined);
  const previous = data.id ? await getPhotos(data.token, data.id) : undefined;
  const images: Record<string, string> = {};
  const ordered: string[] = [];
  let photo_paths: string[] | undefined;
  if (list) {
    for (const p of list.slice(0, MAX_PHOTOS)) {
      if (p.startsWith("data:image/")) { const key = `local:${crypto.randomUUID()}`; images[key] = await storageImage(p); ordered.push(key); }
      else { ordered.push(p); if (previous?.images[p]) images[p] = previous.images[p]; }
    }
    photo_paths = ordered.filter((p) => !p.startsWith("local:"));
  }
  const staging = `draft:${crypto.randomUUID()}`;
  if (Object.keys(images).length) await putPhotos(data.token, { boxId: staging, paths: ordered, images, uploaded: previous?.uploaded ?? {} });
  const saved = await rpc<{ id: string; revision: number }>("k_save_box_checked", {
    _token: data.token,
    _revision: revision,
    _box: { id: data.id ?? null, number: data.number ?? null, restore: !!data.restore, group_id: data.group_id, note: data.note ?? null, decide_by: data.decide_by || null, kid_size: data.kid_size || null, kid_season: data.kid_season || null, location: data.location || null, ...(data.restore && data.for_sale ? { for_sale: true } : {}), ...(photo_paths ? { photo_paths } : {}) },
    _items: data.items,
  }).catch(async (error: unknown) => { await removePhotos(data.token, staging); throw error; });
  if (list) {
    if (Object.keys(images).length) await putPhotos(data.token, { boxId: saved.id, paths: ordered, images, uploaded: previous?.uploaded ?? {} });
    else await removePhotos(data.token, saved.id);
  }
  await removePhotos(data.token, staging);
  if (automaticPhotos()) void syncBoxPhotos(data.token).catch(() => { /* pending images remain for manual retry */ });
  return saved;
}

let syncing = false;
export async function syncBoxPhotos(token: string, progress?: (message: string) => void) {
  if (syncing) throw new Error("Фото уже отправляются, дождитесь окончания");
  syncing = true;
  let sent = 0;
  try {
    const batches = await listPhotos(token);
    for (const batch of batches.filter((b) => !b.boxId.startsWith("draft:"))) {
      const fresh = await getHousehold({ data: { token } });
      const box = fresh.boxes.find((b) => b.id === batch.boxId);
      if (!box) continue;
      for (const p of batch.paths.filter((p) => p.startsWith("local:"))) {
        const image = batch.images[p];
        if (!image || batch.uploaded[p]) continue;
        progress?.(`Отправляю фото ${++sent}…`);
        batch.uploaded[p] = await uploadPhoto(token, image, `${fresh.household.id}/${p.slice(6)}.jpg`);
        await putPhotos(token, batch);
      }
      // A concurrently edited local list must not be replaced by this older batch.
      const current = await getPhotos(token, batch.boxId);
      if (JSON.stringify(current?.paths) !== JSON.stringify(batch.paths)) continue;
      await rpc("k_save_box_checked", { _token: token, _revision: requireRevision(box.id, false, box.revision),
        _box: { ...box, photo_paths: batch.paths.map((p) => batch.uploaded[p] ?? p) },
        _items: fresh.items.filter((i) => i.box_id === box.id) });
      if (batch.paths.length > OLD_PHOTO_CAP) {
        // An outdated database silently cuts the list: keep the local copies and say what to do.
        const stored = (await rpc<{ boxes: { id: string; photo_paths?: string[] }[] }>("k_get", { _token: token })).boxes.find((b) => b.id === box.id);
        if ((stored?.photo_paths?.length ?? 0) < batch.paths.length) throw new Error(`База дома хранит только ${OLD_PHOTO_CAP} фото на сундук. Выполните в ней файл supabase-update.sql — остальные снимки пока остаются на этом устройстве.`);
      }
      const latest = await getPhotos(token, batch.boxId);
      if (JSON.stringify(latest?.paths) === JSON.stringify(batch.paths)) await removePhotos(token, batch.boxId);
    }
    window.dispatchEvent(new CustomEvent("rozitta-photos-synced", { detail: token }));
    return sent;
  } finally { syncing = false; }
}

export async function moveBox({ data }: { data: Tok & { id: string; revision: number | undefined; location: string } }) {
  const revision = requireRevision(data.id, false, data.revision);
  return { revision: await rpc<number>("k_move_box", { _token: data.token, _id: data.id, _location: data.location, _revision: revision }) };
}

export async function deleteBox({ data }: { data: Tok & { id: string } }) {
  await rpc("k_trash_box", { _token: data.token, _id: data.id, _deleted: true });
  return { ok: true };
}
export async function restoreBox({ data }: { data: Tok & { id: string } }) {
  await rpc("k_trash_box", { _token: data.token, _id: data.id, _deleted: false });
  return { ok: true };
}

/** Atomic deletion: the database rejects live chests and IDs outside this home's trash. */
export async function purgeBoxes({ data }: { data: Tok & { ids: string[] } }) {
  if (!data.ids.length) return 0;
  const count = await rpc<number>("k_purge_boxes", { _token: data.token, _ids: [...new Set(data.ids)] });
  await Promise.all(data.ids.map((id) => removePhotos(data.token, id)));
  return count;
}

export type TrashedBox = { id: string; number: number; note: string | null; location: string | null; deleted_at: string };
export async function getTrash({ data }: { data: Tok }): Promise<TrashedBox[]> {
  return (await rpc<TrashedBox[]>("k_trash", { _token: data.token })) ?? [];
}
/** Sale mark on a whole chest (no item) or on one thing in it. Returns the chest's new revision. */
export async function setSale({ data }: { data: Tok & { box: string; item?: string; on: boolean } }) {
  return { revision: await rpc<number>("k_set_sale", { _token: data.token, _box: data.box, _item: data.item ?? null, _on: data.on }) };
}
/** One thing is sold: it leaves its chest, the chest stays. */
export async function sellItem({ data }: { data: Tok & { item: string } }) {
  return { revision: await rpc<number>("k_sell_item", { _token: data.token, _item: data.item }) };
}
export async function decideBox({ data }: { data: Tok & { id: string; date: string | null } }) {
  await rpc("k_decide_box", { _token: data.token, _id: data.id, _date: data.date });
}

export async function saveNote({ data }: { data: Tok & { id?: string; title: string; body: string } }) {
  return { id: await rpc<string>("k_save_note", { _token: data.token, _id: data.id ?? null, _title: data.title, _body: data.body }) };
}
export async function deleteNote({ data }: { data: Tok & { id: string } }) {
  await rpc("k_delete_note", { _token: data.token, _id: data.id });
  return { ok: true };
}

export type Thing = { id: string; space: string; title: string; note: string; watered_at: string | null; fed_at: string | null; created_at: string };
export async function getThings({ data }: { data: Tok }) {
  return (await rpc<Thing[]>("k_things", { _token: data.token })) ?? [];
}
export async function saveThing({ data }: { data: Tok & { id?: string; space: string; title: string; note?: string } }) {
  return { id: await rpc<string>("k_save_thing", { _token: data.token, _id: data.id ?? null, _space: data.space, _title: data.title, _note: data.note ?? "" }) };
}
export async function markThing({ data }: { data: Tok & { id: string; kind: "water" | "feed" } }) {
  await rpc("k_mark_thing", { _token: data.token, _id: data.id, _kind: data.kind });
}
export async function deleteThing({ data }: { data: Tok & { id: string } }) {
  await rpc("k_delete_thing", { _token: data.token, _id: data.id });
}

export type Cloth = { id: string; owner: string; name: string; layer: string; season: string; status: string; size: string; category: string; color: string; location: string; box_id: string | null; photo_path: string | null; photo_url: string | null; created_at: string };
export async function getClothes({ data }: { data: Tok }): Promise<Cloth[]> {
  const list = (await rpc<Omit<Cloth, "photo_url">[]>("k_clothes", { _token: data.token })) ?? [];
  const paths = list.map((c) => c.photo_path).filter((p): p is string => !!p);
  const urls: Record<string, string> = {};
  if (paths.length && navigator.onLine) {
    const { data: signed } = await photos(data.token).createSignedUrls(paths, 60 * 60 * 6);
    for (const x of signed ?? []) if (x.path && x.signedUrl) urls[x.path] = x.signedUrl;
  }
  return list.map((c) => ({ ...c, category: c.category ?? "", color: c.color ?? "", location: c.location ?? "", photo_url: c.photo_path ? urls[c.photo_path] ?? null : null }));
}
export async function saveCloth({ data }: { data: Tok & { id?: string | undefined; owner: string; name: string; layer: string; season: string; status: string; size: string; category: string; color: string; location?: string; box_id: string | null; photo?: string | null } }) {
  const { token, photo, ...c } = data;
  const photo_path = photo?.startsWith("data:image/") ? await uploadPhoto(token, photo) : null;
  return { id: await rpc<string>("k_save_cloth", { _token: token, _c: { ...c, location: c.location ?? "", id: c.id ?? null, photo_path } }) };
}
export async function deleteCloth({ data }: { data: Tok & { id: string } }) {
  await rpc("k_delete_cloth", { _token: data.token, _id: data.id });
}

export type Outfit = { id: string; name: string; owner: string; kind: "look" | "capsule"; packed_ids: string[]; photo_path: string | null; photo_url: string | null; cloth_ids: string[]; created_at: string };
export async function getOutfits({ data }: { data: Tok }): Promise<Outfit[]> {
  const list = (await rpc<Omit<Outfit, "photo_url">[]>("k_outfits", { _token: data.token })) ?? [];
  const paths = list.map((o) => o.photo_path).filter((p): p is string => !!p);
  const urls: Record<string, string> = {};
  if (paths.length && navigator.onLine) {
    const { data: signed } = await photos(data.token).createSignedUrls(paths, 60 * 60 * 6);
    for (const x of signed ?? []) if (x.path && x.signedUrl) urls[x.path] = x.signedUrl;
  }
  return list.map((o) => ({ ...o, cloth_ids: o.cloth_ids ?? [], photo_url: o.photo_path ? urls[o.photo_path] ?? null : null }));
}
export async function saveOutfit({ data }: { data: Tok & { id?: string | undefined; name: string; owner: string; kind: "look" | "capsule"; packed_ids: string[]; cloth_ids: string[]; photo?: string | null } }) {
  const { token, photo, ...o } = data;
  const photo_path = photo?.startsWith("data:image/") ? await uploadPhoto(token, photo) : null;
  return { id: await rpc<string>("k_save_outfit", { _token: token, _o: { ...o, id: o.id ?? null, photo_path } }) };
}
export async function deleteOutfit({ data }: { data: Tok & { id: string } }) {
  await rpc("k_delete_outfit", { _token: data.token, _id: data.id });
}
