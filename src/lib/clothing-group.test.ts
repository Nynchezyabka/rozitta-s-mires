import { describe, expect, it } from "vitest";
import { isClothingGroup } from "./clothing-group";

describe("группы одежды", () => {
  it("не предлагает размер и сезон для Детского", () => {
    expect(isClothingGroup({ name: "Детское" })).toBe(false);
  });
  it("предлагает размер и сезон для Одежды", () => {
    expect(isClothingGroup({ name: "Одежда" })).toBe(true);
  });
  it("считает Детскую одежду одеждой", () => {
    expect(isClothingGroup({ name: "Детская одежда" })).toBe(true);
  });
});