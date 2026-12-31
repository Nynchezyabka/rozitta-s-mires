import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), upload: vi.fn(), storageImage: vi.fn(async (s: string) => s) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ storage: { from: () => ({ upload: mocks.upload }) } }) }));
vi.mock("./storage-image", () => ({ storageImage: mocks.storageImage }));
import { saveBox } from "./store";
import { clearLocalPhotos, listPhotos } from "./local-photos";

describe("saving without waiting for photos", () => {
  beforeEach(() => { localStorage.removeItem("rozitta-auto-photos"); mocks.rpc.mockReset(); mocks.upload.mockReset(); });
  it("writes the inventory but keeps the new image locally without uploading", async () => {
    mocks.rpc.mockReturnValue({ abortSignal: () => Promise.resolve({ data: { id: "saved-box", revision: 1 }, error: null }) });
    await saveBox({ data: { token: "save-photos", group_id: null, items: [{ name: "Плед" }], photos: ["data:image/jpeg;base64,YQ=="] } });
    expect(mocks.upload).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenCalledWith("k_save_box_checked", expect.objectContaining({ _box: expect.objectContaining({ photo_paths: [] }), _items: [{ name: "Плед" }] }));
    const batches = await listPhotos("save-photos");
    expect(batches[0]?.boxId).toBe("saved-box");
    expect(Object.values(batches[0]?.images ?? {})).toEqual(["data:image/jpeg;base64,YQ=="]);
    await clearLocalPhotos("save-photos");
  });
  it("keeps ten photos of a chest and drops the eleventh", async () => {
    mocks.rpc.mockReturnValue({ abortSignal: () => Promise.resolve({ data: { id: "ten-box", revision: 1 }, error: null }) });
    const shots = Array.from({ length: 11 }, (_, i) => `data:image/jpeg;base64,${btoa(String(i))}`);
    await saveBox({ data: { token: "ten-photos", group_id: null, items: [], photos: shots } });
    expect((await listPhotos("ten-photos"))[0]?.paths).toHaveLength(10);
    await clearLocalPhotos("ten-photos");
  });
  it("never falls back to unprotected saving when the function is missing", async () => {
    mocks.rpc.mockReturnValue({ abortSignal: () => Promise.resolve({ data: null, error: { message: "Could not find public.k_save_box_checked in the schema cache" } }) });
    await expect(saveBox({ data: { token: "missing-function", group_id: null, items: [], photos: ["data:image/jpeg;base64,YQ=="] } })).rejects.toThrow("0013_box_revision_guard.sql");
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(await listPhotos("missing-function")).toEqual([]);
    expect(mocks.upload).not.toHaveBeenCalled();
  });
});