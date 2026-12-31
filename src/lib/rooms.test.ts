import { describe, expect, it } from "vitest";
import { inRoom, roomByKey, roomForLocation, roomNotes, ROOMS } from "./rooms";

function room(key: string) {
  const value = roomByKey(key);
  if (!value) throw new Error(`Missing room: ${key}`);
  return value;
}

const boxes = [{ location: "Стеллаж с винилом в гостиной" }, { location: "Гараж, верхняя полка" }, { location: "Под кроватью" }, { location: null }];
describe("rooms", () => {
  it("finds chests by place words", () => {
    expect(inRoom(room("music"), boxes)).toEqual([boxes[0]]);
    expect(inRoom(room("garage"), boxes)).toEqual([boxes[1]]);
  });
  it("puts unclaimed chests in «Всё остальное»", () => {
    expect(inRoom(room("other"), boxes)).toEqual([boxes[2], boxes[3]]);
  });
  it("assigns a pantry once, not to both wardrobe and kitchen", () => {
    const pantry = [{ location: "Кладовка, верхняя полка" }];
    expect(roomForLocation(pantry[0]?.location ?? null)?.key).toBe("wardrobe");
    expect(ROOMS.flatMap((r) => inRoom(r, pantry))).toEqual(pantry);
  });
  it("prefers the physical room over furniture or stored things", () => {
    expect(roomForLocation("Шкаф в детской")?.key).toBe("kids");
    expect(roomForLocation("Кухня, шкаф")?.key).toBe("kitchen");
    expect(roomForLocation("Спортивные вещи в гараже")?.key).toBe("garage");
  });
  it("keeps the office separate from the book corner", () => {
    expect(roomForLocation("Кабинет, шкаф с книгами")?.key).toBe("office");
    expect(roomForLocation("Библиотека, письменный стол")?.key).toBe("library");
    expect(roomForLocation("Рабочий стол в спальне")?.key).toBe("bedroom");
    expect(roomForLocation("Мой кабинет, полка", { office: "Мой кабинет" })?.key).toBe("office");
  });
  it("uses the first physical room when a path names several", () => {
    expect(roomForLocation("Дача, кухня, шкаф")?.key).toBe("dacha");
  });
  it("does not mistake internal substrings for place names", () => {
    expect(roomForLocation("Бескнижный ящик")?.key).toBe("other");
  });
  it("partitions all chests without loss or duplication", () => {
    const list = [...boxes, { location: "Кладовка" }, { location: "Кухня, шкаф" }, { location: "Шкаф в детской" }];
    const assigned = ROOMS.flatMap((r) => inRoom(r, list));
    expect(assigned).toHaveLength(list.length);
    for (const box of list) expect(assigned.filter((b) => b === box)).toHaveLength(1);
  });
});

import { roomForLocation as rfl } from "./rooms";
import { test as t2, expect as e2 } from "vitest";
t2("everyday room names map to their rooms", () => {
  e2(rfl("Спальня / тумбочка")?.key).toBe("bedroom");
  e2(rfl("Прихожая / антресоль")?.key).toBe("wardrobe");
  e2(rfl("Книги и кабинет")?.key).toBe("office");
  e2(rfl("Библиотека фолиантов")?.key).toBe("library");
  e2(rfl("Комната, диван")?.key).toBe("living");
  e2(rfl("Сарай, полка с банками")?.key).toBe("dacha");
  e2(rfl("Чердак, старый сундук")?.key).toBe("attic");
  e2(rfl("Веранда, самовар")?.key).toBe("verandah");
  e2(rfl("Зал, комод", { living: "Зал" })?.key).toBe("living");
  e2(rfl("Моя берлога, шкаф", { living: "Моя берлога" })?.key).toBe("living");
});

describe("вещи без сундука", () => {
  it("у каждой комнаты свой список, без общих ключей", () => {
    const keys = ROOMS.map((r) => roomNotes(r).key);
    expect(keys.every(Boolean)).toBe(true);
    expect(new Set(keys).size).toBe(ROOMS.length);
  });
  it("прежние быстрые списки остаются в своих комнатах", () => {
    expect(roomNotes(room("kitchen")).key).toBe("fridge");
    expect(roomNotes(room("other")).key).toBe("home");
    expect(roomNotes(room("music")).key).toBe("music");
  });
});
