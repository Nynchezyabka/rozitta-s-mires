import { useEffect, useState } from "react";
import wardrobe from "@/assets/space-wardrobe.webp";
import fridge from "@/assets/space-fridge.webp";
import library from "@/assets/space-library.webp";
import plants from "@/assets/space-plants.webp";
import rozitta from "@/assets/rozitta.webp";
import cabbage from "@/assets/cabbage.webp";
import room_living from "@/assets/space-living.webp";
import room_music from "@/assets/space-music.webp";
import room_memory from "@/assets/space-memory.webp";
import room_workshop from "@/assets/space-workshop.webp";
import room_art from "@/assets/space-art.webp";
import room_kids from "@/assets/space-kids.webp";
import room_garage from "@/assets/space-garage.webp";
import room_sport from "@/assets/space-sport.webp";
import room_beauty from "@/assets/space-beauty.webp";
import room_balcony from "@/assets/space-balcony.webp";
import room_shed from "@/assets/space-dacha.webp";
import room_attic from "@/assets/space-attic.webp";
import room_verandah from "@/assets/space-verandah.webp";
import room_office from "@/assets/space-office.webp";
import room_bedroom from "@/assets/space-bedroom.webp";
import { searchWords } from "./search";
import { spaceByKey, type Space } from "./spaces";

/** A room groups chests by words found in their "Где стоит" text. `notes` is the key of its list of things kept without a chest; six rooms keep the keys of the old quick lists. */
export type Room = { key: string; title: string; icon: string; hint: string; img?: string; words: string[]; notes: string; starter?: string[] };

export const ROOMS: Room[] = [
  { key: "living", img: room_living, title: "Комната", icon: "🛋️", hint: "Диван, стеллажи, всё под рукой", words: ["комнат", "зал", "гостин", "диван"], notes: "living", starter: ["Гладильная доска", "Пылесос", "Настольные игры"] },
  { key: "wardrobe", title: "Прихожая и шкафы", icon: "🚪", hint: "Одежда, пледы, сезонное", img: wardrobe, words: ["шкаф", "кладов", "гардероб", "антресол", "коридор", "прихож"], notes: "wardrobe" },
  { key: "kitchen", title: "Кухня", icon: "❄️", hint: "Посуда, запасы, морозилка", img: fridge, words: ["кухн", "холодил", "морозил", "буфет"], notes: "fridge" },
  { key: "library", title: "Книги", icon: "📚", hint: "Книги, журналы, комиксы", img: library, words: ["библиот", "книж", "книг"], notes: "library" },
  { key: "office", title: "Кабинет", icon: "🖋️", hint: "Рабочий стол, папки, письменные принадлежности", img: room_office, words: ["кабинет", "рабочий стол", "письменный стол"], notes: "office", starter: ["Принтер", "Папки с бумагами", "Зарядки"] },
  { key: "music", img: room_music, title: "Музыка и пластинки", icon: "📻", hint: "Винил, кассеты, диафильмы, видео", words: ["фонотек", "винил", "пластин", "граммоф", "проигрыв", "стеллаж с музык", "музык"], notes: "music", starter: ["Проигрыватель", "Колонки", "Гитара"] },
  { key: "memory", img: room_memory, title: "Фото и архив", icon: "🎞️", hint: "Фото, плёнки, письма, VHS", words: ["архив", "памят", "альбом"], notes: "memory", starter: ["Фотоальбомы", "Диапроектор", "Коробка с письмами"] },
  { key: "workshop", img: room_workshop, title: "Мастерская", icon: "🛠️", hint: "Инструменты, ремонт, запчасти", words: ["мастерск", "инструмент", "верстак"], notes: "workshop", starter: ["Стремянка", "Дрель", "Ящик с инструментами"] },
  { key: "art", img: room_art, title: "Творчество и рукоделие", icon: "🎨", hint: "Краски, холсты, рукоделие", words: ["художеств", "творч", "мольберт", "рукодел", "студи"], notes: "art", starter: ["Мольберт", "Швейная машинка", "Рулоны ткани"] },
  { key: "bedroom", img: room_bedroom, title: "Спальня", icon: "🛏️", hint: "Постельное, пледы, тумбочки", words: ["спальн"], notes: "bedroom", starter: ["Запасные подушки", "Гладильная доска", "Увлажнитель"] },
  { key: "kids", img: room_kids, title: "Детская", icon: "🧸", hint: "Игрушки, одежда на вырост", words: ["детск"], notes: "kids", starter: ["Коляска", "Самокат", "Санки"] },
  { key: "garage", img: room_garage, title: "Гараж", icon: "🚗", hint: "Колёса, лыжи, сноуборд", words: ["гараж"], notes: "garage", starter: ["Зимние шины", "Домкрат", "Насос"] },
  { key: "sport", img: room_sport, title: "Спорт и колёса", icon: "🚲", hint: "Велосипеды, лыжи, походное", words: ["спорт", "велосип", "тренаж", "походн"], notes: "sport", starter: ["Велосипед", "Лыжи", "Гантели"] },
  { key: "beauty", img: room_beauty, title: "Ванная и косметика", icon: "🪞", hint: "Косметика, украшения, сумки", words: ["будуар", "ванн", "туалетн", "трюмо", "комод", "косметич", "шкатулк"], notes: "beauty", starter: ["Фен", "Сушилка для белья", "Весы"] },
  { key: "balcony", img: room_balcony, title: "Балкон и лоджия", icon: "🪴", hint: "Сезонное, банки, ящики", words: ["балкон", "лоджи"], notes: "balcony", starter: ["Сушилка", "Складные стулья", "Пустые банки"] },
  { key: "dacha", img: room_shed, title: "Сарай", icon: "🏡", hint: "Садовое, погреб, удобрения", words: ["сара", "погреб", "подвал", "хозблок", "дач"], notes: "dacha", starter: ["Лопаты и грабли", "Газонокосилка", "Шланг"] },
  { key: "attic", img: room_attic, title: "Чердак", icon: "🕸️", hint: "Сундуки, старые вещи, сушёные травы", words: ["чердак", "мансард", "под крыш"], notes: "attic", starter: ["Ёлка", "Чемоданы", "Раскладушка"] },
  { key: "verandah", img: room_verandah, title: "Веранда", icon: "🫖", hint: "Самовар, варенье, дачная посуда", words: ["веранд", "террас", "крыльц"], notes: "verandah", starter: ["Самовар", "Плетёные кресла", "Корзины"] },
  { key: "plants", title: "Растения", icon: "🌿", hint: "Растения: полив и подкормка", img: plants, words: ["оранжер", "подоконник", "растен"], notes: "plants" },
  { key: "aid", title: "Аптечка", icon: "💊", hint: "Лекарства и пластыри", img: rozitta, words: ["аптечк", "лекарств"], notes: "aid" },
  { key: "other", title: "Всё остальное", icon: "🥬", hint: "Без комнаты", img: cabbage, words: [], notes: "home" },
];

/** The room's list of things kept without a chest: an old quick list where one exists, otherwise the room itself. */
export function roomNotes(room: Room): Space {
  return spaceByKey(room.notes) ?? { key: room.notes, title: room.title, hint: room.hint, img: room.img ?? "", starter: room.starter ?? [] };
}

export const DEFAULT_ROOMS = ["living", "bedroom", "wardrobe", "kitchen", "library", "music", "workshop", "kids", "plants"];
export const roomByKey = (k: string) => ROOMS.find((r) => r.key === k);

/** Physical rooms outrank furniture/content: a wardrobe in a nursery belongs to the nursery. */
const PLACE_WORDS: Record<string, string[]> = {
  living: ["комнат", "зал"], bedroom: ["спальн"], wardrobe: ["гардероб", "кладов", "коридор", "прихож"], kitchen: ["кухн"],
  library: ["библиот"], office: ["кабинет"], music: ["фонотек"], memory: ["архив"],
  workshop: ["мастерск"], art: ["студи", "художеств"], kids: ["детск"],
  garage: ["гараж"], sport: ["спортзал"], beauty: ["будуар", "ванн"],
  balcony: ["балкон", "лоджи"], dacha: ["сара", "погреб", "подвал", "хозблок", "дач"],
  attic: ["чердак", "мансард"], verandah: ["веранд", "террас", "крыльц"],
  plants: ["оранжер"], aid: ["аптечк", "зельевар"],
};

/** One deterministic assignment, independent of which rooms the device displays. */
export function roomForLocation(location: string | null, customNames?: Record<string, string>): Room | undefined {
  const words = searchWords(location ?? "");
  const candidates = ROOMS.flatMap((room) => {
    const custom = customNames?.[room.key]?.trim();
    const patterns = [...room.words, ...(PLACE_WORDS[room.key] ?? []), ...(custom ? [custom] : [])];
    return patterns.flatMap((pattern) => {
      const parts = searchWords(pattern);
      if (!parts.length) return [];
      const start = words.findIndex((_, i) => parts.every((part, j) => words[i + j]?.startsWith(part)));
      const physical = (PLACE_WORDS[room.key] ?? []).includes(pattern) || (!!custom && pattern === custom);
      return start < 0 ? [] : [{ room, start, physical, length: pattern.length }];
    });
  });
  candidates.sort((a, b) => Number(b.physical) - Number(a.physical) || a.start - b.start || b.length - a.length);
  return candidates[0]?.room ?? roomByKey("other");
}

/** Chests appear in exactly one room; unrecognized places go to "other". */
export function inRoom<T extends { location: string | null }>(room: Room, boxes: T[], customNames?: Record<string, string>): T[] {
  return boxes.filter((b) => roomForLocation(b.location, customNames)?.key === room.key);
}

const KEY = "rooms-shown";
const NAMES_KEY = "room-names";
export function getShownRooms(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); return Array.isArray(v) ? v : DEFAULT_ROOMS; } catch { return DEFAULT_ROOMS; }
}
export function setShownRooms(keys: string[]) { localStorage.setItem(KEY, JSON.stringify(keys)); }
export function getRoomNames(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(NAMES_KEY) ?? "null");
    return v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, string> : {};
  } catch { return {}; }
}
export function setRoomName(key: string, name: string): Record<string, string> {
  const next = { ...getRoomNames() };
  const clean = name.trim().slice(0, 40);
  if (clean) next[key] = clean; else delete next[key];
  localStorage.setItem(NAMES_KEY, JSON.stringify(next));
  return next;
}
export const roomTitle = (r: Room, names?: Record<string, string>) => names?.[r.key]?.trim() || r.title;
export function useRoomNames() {
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => setNames(getRoomNames()), []);
  return [names, setNames] as const;
}
