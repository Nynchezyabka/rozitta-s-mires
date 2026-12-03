import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { automaticPhotos, clearLocalPhotos, getPhotos, listPhotos, photoScope, putPhotos } from "./local-photos";
import { missingSaveFunction } from "./save-error";

describe("local chest photos", () => {
  it("keeps local photos in the same house only and preserves their order", async () => {
    const batch = { boxId: "box", paths: ["local:first", "cloud/second"], images: { "local:first": "data:image/jpeg;base64,YQ==" }, uploaded: {} };
    await putPhotos("photo-house-a", batch);
    expect(await getPhotos("photo-house-a", "box")).toEqual(batch);
    expect(await listPhotos("photo-house-b")).toEqual([]);
    await clearLocalPhotos("photo-house-a");
    expect(await getPhotos("photo-house-a", "box")).toBeUndefined();
  });
  it("separates backend scopes", () => {
    expect(photoScope("backend-a", "same-token")).not.toEqual(photoScope("backend-b", "same-token"));
  });
  it("does not send automatically until explicitly enabled", () => {
    localStorage.removeItem("rozitta-auto-photos");
    expect(automaticPhotos()).toBe(false);
    localStorage.setItem("rozitta-auto-photos", "yes");
    expect(automaticPhotos()).toBe(true);
    localStorage.removeItem("rozitta-auto-photos");
  });
  it("recognizes the exact missing-function error without blaming other failures", () => {
    expect(missingSaveFunction("Could not find the function public.k_save_box_checked(_box, _items, _revision, _token) in the schema cache")).toBe(true);
    expect(missingSaveFunction("Failed to fetch")).toBe(false);
  });
});