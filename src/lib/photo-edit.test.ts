import { describe, expect, it } from "vitest";
import { makeCover } from "./photo-edit";

describe("главное фото сундука", () => {
  it("ставит выбранное фото первым и сохраняет порядок остальных", () => {
    expect(makeCover(["a", "b", "c", "d"], 2)).toEqual(["c", "a", "b", "d"]);
  });
  it("не меняет список, если фото уже главное или его нет", () => {
    const list = ["a", "b"];
    expect(makeCover(list, 0)).toBe(list);
    expect(makeCover(list, 5)).toBe(list);
  });
});
