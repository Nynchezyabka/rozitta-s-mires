import { describe, expect, it } from "vitest";
import { wrapStickerItems } from "./stickers";

const mono = (s: string) => s.length * 10;

describe("wrapStickerItems", () => {
  it("wraps a single long item onto multiple lines without truncating", () => {
    const lines = wrapStickerItems(["Детская зимняя куртка на рост 98"], 160, 5, mono);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines[0]?.text.startsWith("• Детская")).toBe(true);
    expect(lines[0]?.indent).toBe(false);
    expect(lines[1]?.indent).toBe(true);
    expect(lines.map((l) => l.text).join(" ")).not.toContain("…");
    expect(lines.map((l) => l.text).join(" ")).toContain("98");
  });

  it("appends +N when items exceed available lines", () => {
    const items = ["Куртка", "Шапка", "Шарф", "Варежки", "Штаны"];
    const lines = wrapStickerItems(items, 160, 3, mono);
    expect(lines).toHaveLength(3);
    expect(lines[2]?.text).toContain("+2");
  });
});
import { wrapStickerText } from "./stickers";

describe("подпись сундука на наклейке", () => {
  it("переносит свой текст по ширине и ничего не теряет", () => {
    const lines = wrapStickerText("Детские мелочи разных размеров", 120, mono);
    expect(lines.every((l) => mono(l) <= 120)).toBe(true);
    expect(lines.join(" ")).toBe("Детские мелочи разных размеров");
  });
  it("делит слово, которое длиннее строки", () => {
    const lines = wrapStickerText("Электромясорубка", 50, mono);
    expect(lines.join("")).toBe("Электромясорубка");
    expect(lines.every((l) => mono(l) <= 50)).toBe(true);
  });
});
