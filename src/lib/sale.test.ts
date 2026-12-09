import { describe, expect, it } from "vitest";
import { saleList } from "./sale";
import { missingFunction } from "./save-error";

const box = (id: string, number: number, for_sale = false) => ({ id, number, for_sale, group_id: null, photo_path: null, photo_url: null, photo_paths: [], photo_urls: [], note: null, decide_by: null, kid_size: null, kid_season: null, location: null, created_at: "" });
const item = (id: string, box_id: string, name: string, for_sale = false) => ({ id, box_id, name, kind: "item", author: null, needs_review: false, category: null, for_sale });

describe("метка «На продажу»", () => {
  it("одна вещь на продажу не тянет за собой остальной сундук", () => {
    const list = saleList({ boxes: [box("a", 1)], items: [item("1", "a", "Свитер", true), item("2", "a", "Шапка")] });
    expect(list.map((x) => x.title)).toEqual(["Свитер"]);
    expect(list[0]?.kind).toBe("item");
  });
  it("сундук целиком показывается одной строкой, без повтора его вещей", () => {
    const list = saleList({ boxes: [box("a", 2, true)], items: [item("1", "a", "Книга", true), item("2", "a", "Книга 2")] });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ kind: "box", number: 2, count: 2 });
  });
  it("без отметок список пуст", () => {
    expect(saleList({ boxes: [box("a", 1)], items: [item("1", "a", "Свитер")] })).toEqual([]);
  });
});

describe("необновлённая база", () => {
  it("отсутствующая функция корзины распознаётся, обычная ошибка — нет", () => {
    expect(missingFunction("Could not find the function public.k_trash(_token) in the schema cache")).toBe(true);
    expect(missingFunction("Дом не найден — проверьте ссылку")).toBe(false);
  });
});
