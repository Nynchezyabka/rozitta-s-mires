import { BLOOMS, type BloomId } from "./coach";

export type GardenId = BloomId | "mushroom" | "fern" | "copper-fern" | "ajuga" | "veronica" | "moneywort" | "dogwood" | "hosta";
export type Habitat = "pond" | "woodland" | "edge" | "meadow" | "potager" | "glasshouse" | "grotto" | "physick" | "moor";
export type PotagerId = "p-romanesco" | "p-cabbage" | "chard" | "artichoke" | "kale" | "herbs" | "calendula" | "strawberry"
  | "p-beans" | "p-chives" | "p-nasturtium" | "p-borage" | "p-beet" | "p-lettuce" | "p-pumpkin" | "p-basil";
export type NewRoomPlantId =
  | "gr-sagina" | "gr-leucobryum" | "gr-sphagnum"
  | "gl-lemon" | "gl-asparagus" | "gl-asparagus2" | "gl-succulents" | "gl-gull" | "gl-compass" | "gl-toadtear" | "gl-feather"
  | "gl-leucadendron" | "gl-chrysanthemum" | "gl-ficus"
  | "gr-viburnum" | "gr-adiantum" | "gr-asarum" | "gr-hellebore" | "gr-cyclamen"
  | "ph-digitalis" | "ph-angelica" | "ph-artemisia" | "ph-salvia" | "ph-thyme"
  | "mo-eryngium" | "mo-sanguisorba" | "mo-heather" | "mo-deschampsia" | "mo-anemone"
  | "gl-pelargonium" | "gl-wateringcan" | "gl-hyacinth" | "gl-hoya" | "gl-mister" | "gr-asplenium" | "gr-polystichum" | "gr-matteuccia" | "gr-marchantia" | "gr-saxifraga" | "gr-tiarella" | "gr-shell" | "gr-button" | "gr-glass" | "gr-boat" | "gr-letters" | "ph-lavender" | "ph-melissa" | "ph-chamomile" | "ph-yarrow" | "ph-hypericum" | "ph-echinacea" | "ph-valerian" | "ph-nepeta" | "ph-bottle" | "ph-scales" | "ph-pouch" | "mo-eriophorum" | "mo-bilberry" | "mo-cranberry" | "mo-juniper" | "mo-molinia" | "mo-sedge" | "mo-crowberry" | "mo-lichen" | "mo-hagstone" | "mo-bell" | "mo-cairn";
export type Room = "pond" | "potager" | "glasshouse" | "grotto" | "physick" | "moor";
export type Layer = "structure" | "perennial" | "groundcover" | "water" | "hanging" | "wonder";

export const HABITATS: Record<Habitat, string> = {
  pond: "Вода", woodland: "Лесная тень", edge: "Влажная опушка", meadow: "Солнечная поляна", potager: "Огород потаже",
  glasshouse: "Тёплая оранжерея", grotto: "Сырой каменистый грот", physick: "Сухой аптекарский дворик", moor: "Открытая пустошь",
};
export const LAYERS: Record<Layer, string> = {
  structure: "Каркас сада", perennial: "Средний ярус", groundcover: "Живой ковёр", water: "Водный ярус", hanging: "Ампельный ярус", wonder: "Волшебная диковинка",
};

export type GardenPlant = {
  id: GardenId | PotagerId | NewRoomPlantId; name: string; botanical: string; habitat: Habitat; layer: Layer;
  x: number; y: number; size: number;
  /** Optional explicit occlusion depth; natural ground scenes use y. */
  depth?: number;
};

// Keep the original first eight rewards. Coordinates follow planted areas, never the path.
export const GARDEN_PLANTS: GardenPlant[] = [
  { ...BLOOMS[0], botanical: "Nymphaea", habitat: "pond", layer: "water", x: 61, y: 56, size: 10 },
  { ...BLOOMS[1], botanical: "Dianthus · Green Trick", habitat: "meadow", layer: "perennial", x: 65, y: 81, size: 5.5 },
  { ...BLOOMS[2], botanical: "Brassica oleracea · Romanesco", habitat: "meadow", layer: "perennial", x: 10, y: 73, size: 6 },
  { ...BLOOMS[3], botanical: "Eryngium", habitat: "meadow", layer: "perennial", x: 73, y: 78, size: 7 },
  { ...BLOOMS[4], botanical: "Rosa · Veggie", habitat: "meadow", layer: "perennial", x: 35, y: 62, size: 7 },
  { ...BLOOMS[5], botanical: "Chrysanthemum", habitat: "meadow", layer: "perennial", x: 17, y: 65, size: 7 },
  { ...BLOOMS[6], botanical: "Nymphaea", habitat: "pond", layer: "water", x: 77, y: 59, size: 9 },
  { ...BLOOMS[7], botanical: "Paeonia", habitat: "edge", layer: "perennial", x: 22, y: 56, size: 8 },
  { id: "mushroom", name: "Неоновые мицены", botanical: "Сказочные грибы · не ботанический вид", habitat: "woodland", layer: "groundcover", x: 92, y: 87, size: 6 },
  { id: "fern", name: "Зелёный папоротник", botanical: "Щитовник · Dryopteris", habitat: "woodland", layer: "perennial", x: 7, y: 61, size: 10 },
  { id: "copper-fern", name: "Медный папоротник", botanical: "Dryopteris erythrosora", habitat: "woodland", layer: "perennial", x: 94, y: 64, size: 10 },
  { id: "ajuga", name: "Живучка ползучая", botanical: "Ajuga reptans", habitat: "edge", layer: "groundcover", x: 81, y: 94, size: 11 },
  { id: "veronica", name: "Вероника волосистая", botanical: "Veronica · голубой цветочный ковёр", habitat: "edge", layer: "groundcover", x: 17, y: 90, size: 11 },
  { id: "moneywort", name: "Вербейник монетчатый", botanical: "Lysimachia nummularia", habitat: "edge", layer: "groundcover", x: 73, y: 85, size: 10 },
  { id: "dogwood", name: "Дёрен с красными ветками", botanical: "Cornus alba", habitat: "edge", layer: "structure", x: 78, y: 43, size: 9 },
  { id: "hosta", name: "Голубая хоста", botanical: "Hosta", habitat: "woodland", layer: "perennial", x: 84, y: 78, size: 10 },
];

export function gardenRewardAt(index: number): GardenPlant {
  const i = ((Math.trunc(index) % GARDEN_PLANTS.length) + GARDEN_PLANTS.length) % GARDEN_PLANTS.length;
  return GARDEN_PLANTS[i] ?? GARDEN_PLANTS[0] ?? { id: "lily", name: "Кувшинка", botanical: "Nymphaea", habitat: "pond", layer: "water", x: 73, y: 60, size: 12 };
}

/** Repeated rewards thicken permanent drifts rather than replacing earlier plants. */
export function gardenPlantings(total: number) {
  const count = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0;
  return GARDEN_PLANTS.flatMap((plant, index) => {
    const earned = count <= index ? 0 : Math.ceil((count - index) / GARDEN_PLANTS.length);
    return earned ? [{ ...plant, earned, copies: Math.min(3, earned) }] : [];
  });
}
/** Second garden room: opens through the arch once the pond has this many steps. */
export const POTAGER_UNLOCK = 16;
export const isPotagerOpen = (pondSteps: number) => pondSteps >= POTAGER_UNLOCK;

// Coordinates sit on the empty soil of the raised beds in potager.webp.
export const POTAGER_PLANTS: GardenPlant[] = [
  { id: "p-romanesco", name: "Романеско", botanical: "Brassica oleracea · Romanesco", habitat: "potager", layer: "perennial", x: 25, y: 46, size: 7.5, depth: 47 },
  { id: "calendula", name: "Календула", botanical: "Calendula officinalis", habitat: "potager", layer: "groundcover", x: 47, y: 54, size: 7.5, depth: 57 },
  { id: "chard", name: "Мангольд", botanical: "Beta vulgaris · Rainbow", habitat: "potager", layer: "perennial", x: 60, y: 33, size: 8, depth: 35 },
  { id: "herbs", name: "Пряные травы", botanical: "Salvia · Thymus · Rosmarinus", habitat: "potager", layer: "groundcover", x: 81, y: 40, size: 5, depth: 41 },
  { id: "p-cabbage", name: "Капустная роза", botanical: "Brassica oleracea · декоративная", habitat: "potager", layer: "perennial", x: 34, y: 42, size: 7.5, depth: 47 },
  { id: "artichoke", name: "Артишок", botanical: "Cynara scolymus", habitat: "potager", layer: "structure", x: 51, y: 31, size: 9, depth: 35 },
  { id: "kale", name: "Кейл Неро ди Тоскана", botanical: "Brassica oleracea · Cavolo nero", habitat: "potager", layer: "perennial", x: 16, y: 44, size: 8, depth: 47 },
  { id: "strawberry", name: "Земляника", botanical: "Fragaria vesca", habitat: "potager", layer: "groundcover", x: 69, y: 73, size: 6, depth: 77 },
  { id: "p-beans", name: "Алая фасоль на ивовом конусе", botanical: "Phaseolus coccineus", habitat: "potager", layer: "structure", x: 82, y: 68, size: 8, depth: 77 },
  { id: "p-chives", name: "Шнитт-лук", botanical: "Allium schoenoprasum", habitat: "potager", layer: "perennial", x: 37, y: 52, size: 6.5, depth: 57 },
  { id: "p-nasturtium", name: "Настурция", botanical: "Tropaeolum majus", habitat: "potager", layer: "groundcover", x: 57, y: 53, size: 7.5, depth: 57 },
  { id: "p-borage", name: "Огуречная трава", botanical: "Borago officinalis", habitat: "potager", layer: "perennial", x: 79, y: 73, size: 6, depth: 77 },
  { id: "p-beet", name: "Свёкла", botanical: "Beta vulgaris", habitat: "potager", layer: "perennial", x: 68, y: 34, size: 6.5, depth: 35 },
  { id: "p-lettuce", name: "Дуболистный салат", botanical: "Lactuca sativa", habitat: "potager", layer: "groundcover", x: 85, y: 41, size: 5, depth: 41 },
  { id: "p-pumpkin", name: "Тыква", botanical: "Cucurbita pepo", habitat: "potager", layer: "groundcover", x: 74, y: 77, size: 7, depth: 77 },
  { id: "p-basil", name: "Фиолетовый базилик", botanical: "Ocimum basilicum", habitat: "potager", layer: "perennial", x: 43, y: 30, size: 6.5, depth: 35 },
];

export const potagerRewardAt = (index: number): GardenPlant => {
  const i = ((Math.trunc(index) % POTAGER_PLANTS.length) + POTAGER_PLANTS.length) % POTAGER_PLANTS.length;
  return POTAGER_PLANTS[i] ?? POTAGER_PLANTS[0]!;
};

export function potagerPlantings(total: number) {
  const count = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0;
  return POTAGER_PLANTS.flatMap((plant, index) => {
    const earned = count <= index ? 0 : Math.ceil((count - index) / POTAGER_PLANTS.length);
    return earned ? [{ ...plant, earned, copies: Math.min(3, earned) }] : [];
  });
}

/** Night garden from 21:00 to 06:00 local device time. */
export const isNightHour = (hour: number) => hour >= 21 || hour < 6;

const p = (id: NewRoomPlantId, name: string, botanical: string, habitat: Habitat, layer: Layer, x: number, y: number, size: number): GardenPlant =>
  ({ id, name, botanical, habitat, layer, x, y, size });

/** Rooms in walking order; each opens after ROOM_UNLOCK steps in the previous one. */
export const ROOM_ORDER: Room[] = ["pond", "potager", "glasshouse", "grotto", "physick", "moor"];
export const ROOM_UNLOCK = POTAGER_UNLOCK;
export const ROOM_NAMES: Record<Room, string> = {
  pond: "Лесной пруд", potager: "Огород потаже", glasshouse: "Старая оранжерея",
  grotto: "Мшистый грот", physick: "Аптекарский дворик", moor: "Сумеречная пустошь",
};
export const ROOM_EMPTY: Record<Room, string> = {
  pond: "Пруд ждёт первую кувшинку. Розитта никуда не торопится.",
  potager: "Грядки ждут первый шаг. Следующий посадит романеско.",
  glasshouse: "Под стеклом тепло и пусто. Первым поселится лимонное деревце.",
  grotto: "У родника тихо. Первый шаг посадит калину-пагоду.",
  physick: "Каменные грядки ждут трав. Первой взойдёт наперстянка.",
  moor: "Над пустошью первая звезда. Первым вырастет синеголовник.",
};

// Coordinates sit on the open soil, beds and grass of each background.
export const ROOM_PLANTS: Record<Room, GardenPlant[]> = {
  pond: GARDEN_PLANTS,
  potager: POTAGER_PLANTS,
  // Bottom-anchored on the workbench, shelves and the hanging basket of the dusk glasshouse.
  glasshouse: [
    p("gl-lemon", "Лимонное деревце", "Citrus × limon", "glasshouse", "structure", 31, 66, 16),
    p("gl-asparagus", "Аспарагус перистый", "Asparagus densiflorus", "glasshouse", "hanging", 30, 40, 13),
    p("gl-succulents", "Суккуленты: эхеверии, толстянка, очиток", "Echeveria · Crassula · Sedum", "glasshouse", "perennial", 82, 71, 6),
    p("gl-gull", "Чайка в гнезде — высиживает звёздное яйцо", "Larus fabulosus · сказочная птица", "glasshouse", "wonder", 13, 22, 11),
    p("gl-chrysanthemum", "Хризантемы: винный помпон и персиковый паук", "Chrysanthemum", "glasshouse", "perennial", 23, 67, 8),
    p("gl-ficus", "Фикус карликовый в подвесной корзине", "Ficus pumila", "glasshouse", "hanging", 87, 26, 12),
    p("gl-compass", "Звёздный компас — чайка вынесла из гнезда", "Артефакт · всегда показывает домой", "glasshouse", "wonder", 24, 38, 3),
    p("gl-leucadendron", "Леукадендрон", "Leucadendron", "glasshouse", "perennial", 96, 69, 6),
    p("gl-toadtear", "Жабья слеза — второй подарок чайки", "Артефакт · светится, когда кто-то рядом квакает", "glasshouse", "wonder", 91, 80, 3),
    p("gl-asparagus2", "Аспарагус во второй корзине", "Asparagus densiflorus", "glasshouse", "hanging", 68, 42, 12),
    p("gl-feather", "Лунное перо в бутылочке", "Артефакт · выпало у чайки в полнолуние", "glasshouse", "wonder", 8, 69, 4),
    p("gl-pelargonium", "Розебудная пеларгония", "Pelargonium · Rosebud", "glasshouse", "perennial", 41, 63, 9),
    p("gl-wateringcan", "Медная лейка", "Старая лейка · помнит все засухи", "glasshouse", "wonder", 87, 81, 7),
    p("gl-hyacinth", "Гиацинт в стеклянной колбе", "Hyacinthus orientalis", "glasshouse", "perennial", 14, 67, 5),
    p("gl-hoya", "Хойя на обруче", "Hoya carnosa", "glasshouse", "perennial", 90, 69, 7),
    p("gl-mister", "Латунный опрыскиватель", "Диковинка · туман в ручном исполнении", "glasshouse", "wonder", 97, 79, 3.5),
  ],
  grotto: [
    p("gr-viburnum", "Калина складчатая", "Viburnum plicatum", "grotto", "structure", 26, 70, 14),
    p("gr-hellebore", "Морозник", "Helleborus × hybridus", "grotto", "perennial", 42, 79, 8),
    p("gr-adiantum", "Адиантум, венерин волос", "Adiantum pedatum", "grotto", "perennial", 53, 44, 8),
    p("gr-asarum", "Копытень европейский", "Asarum europaeum", "grotto", "groundcover", 20, 87, 10),
    p("gr-cyclamen", "Цикламен плющелистный", "Cyclamen hederifolium", "grotto", "groundcover", 39, 91, 8),
    p("gr-asplenium", "Костенец сколопендровый", "Asplenium scolopendrium", "grotto", "perennial", 9, 58, 10),
    p("gr-polystichum", "Многорядник щетинконосный", "Polystichum setiferum", "grotto", "perennial", 34, 53, 10),
    p("gr-matteuccia", "Страусник", "Matteuccia struthiopteris", "grotto", "structure", 71, 70, 12),
    p("gr-marchantia", "Маршанция на мокром камне", "Marchantia polymorpha", "grotto", "groundcover", 77, 45, 6),
    p("gr-saxifraga", "Камнеломка теневая", "Saxifraga umbrosa", "grotto", "groundcover", 13, 75, 7),
    p("gr-tiarella", "Тиарелла", "Tiarella cordifolia", "grotto", "perennial", 61, 87, 8),
    p("gr-shell", "Ракушка с каплей родника", "Сокровище · море оставило свой адрес", "grotto", "wonder", 81, 62, 3),
    p("gr-button", "Перламутровая пуговка", "Сокровище · от чьего-то важного пальто", "grotto", "wonder", 29, 58, 2),
    p("gr-glass", "Обкатанные стёклышки", "Сокровище · острые углы остались в прошлом", "grotto", "wonder", 67, 73, 3),
    p("gr-boat", "Кораблик из сосновой коры", "Сокровище · готов к маленькой экспедиции", "grotto", "wonder", 66, 52, 4),
    p("gr-letters", "Письма под зелёной ленточкой", "Сокровище · адресат, кажется, мох", "grotto", "wonder", 15, 60, 3),
    p("gr-sagina", "Мшанка с белыми звёздочками", "Sagina subulata · цветущий почвопокровник, не мох", "grotto", "groundcover", 47, 91, 13),
    p("gr-leucobryum", "Сизые подушки мха", "Leucobryum glaucum", "grotto", "groundcover", 42, 41, 10),
    p("gr-sphagnum", "Сфагнум у родника", "Sphagnum", "grotto", "groundcover", 57, 74, 11),
  ],
  physick: [
    p("ph-digitalis", "Наперстянка пурпурная", "Digitalis purpurea", "physick", "structure", 58, 54, 9),
    p("ph-artemisia", "Полынь серебристая", "Artemisia absinthium", "physick", "perennial", 20, 79, 8),
    p("ph-angelica", "Дягиль", "Angelica archangelica", "physick", "structure", 49, 49, 10),
    p("ph-salvia", "Шалфей мускатный", "Salvia sclarea", "physick", "perennial", 37, 82, 7),
    p("ph-thyme", "Тимьян ползучий", "Thymus serpyllum", "physick", "groundcover", 31, 89, 7),
    p("ph-lavender", "Лаванда", "Lavandula angustifolia", "physick", "perennial", 43, 57, 7),
    p("ph-melissa", "Мелисса", "Melissa officinalis", "physick", "perennial", 24, 77, 7),
    p("ph-chamomile", "Ромашка аптечная", "Matricaria chamomilla", "physick", "perennial", 49, 59, 6),
    p("ph-yarrow", "Тысячелистник", "Achillea millefolium", "physick", "perennial", 39, 54, 7),
    p("ph-hypericum", "Зверобой", "Hypericum perforatum", "physick", "perennial", 32, 80, 7),
    p("ph-echinacea", "Эхинацея", "Echinacea purpurea", "physick", "perennial", 56, 59, 7),
    p("ph-valerian", "Валериана", "Valeriana officinalis", "physick", "structure", 54, 50, 9),
    p("ph-nepeta", "Котовник", "Nepeta × faassenii", "physick", "perennial", 23, 88, 7),
    p("ph-bottle", "Янтарный флакон с папоротником", "Диковинка · этикетку забрал ветер", "physick", "wonder", 89, 43, 2.5),
    p("ph-scales", "Аптекарские весы", "Диковинка · взвесят щепотку терпения", "physick", "wonder", 91, 78, 5),
    p("ph-pouch", "Мешочек сушёных трав", "Диковинка · лето про запас", "physick", "wonder", 86, 78, 3),
  ],
  moor: [
    p("mo-eryngium", "Синеголовник", "Eryngium", "moor", "structure", 53, 70, 9),
    p("mo-heather", "Вереск", "Calluna vulgaris", "moor", "groundcover", 70, 86, 11),
    p("mo-sanguisorba", "Кровохлёбка лекарственная", "Sanguisorba officinalis", "moor", "perennial", 40, 74, 9),
    p("mo-deschampsia", "Щучка дернистая", "Deschampsia cespitosa", "moor", "perennial", 82, 73, 11),
    p("mo-anemone", "Анемона японская", "Anemone × hybrida", "moor", "perennial", 61, 61, 8),
    p("mo-eriophorum", "Пушица", "Eriophorum angustifolium", "moor", "perennial", 46, 71, 8),
    p("mo-bilberry", "Черника", "Vaccinium myrtillus", "moor", "groundcover", 61, 78, 8),
    p("mo-cranberry", "Клюква", "Vaccinium oxycoccos", "moor", "groundcover", 80, 85, 8),
    p("mo-juniper", "Карликовый можжевельник", "Juniperus communis", "moor", "structure", 94, 74, 11),
    p("mo-molinia", "Молиния голубая", "Molinia caerulea", "moor", "perennial", 68, 64, 9),
    p("mo-sedge", "Осока", "Carex", "moor", "perennial", 51, 85, 10),
    p("mo-crowberry", "Водяника", "Empetrum nigrum", "moor", "groundcover", 91, 91, 9),
    p("mo-lichen", "Ягель на камне", "Cladonia rangiferina", "moor", "groundcover", 35, 61, 5),
    p("mo-hagstone", "Камень с отверстием", "Находка · ветер смотрит сквозь него", "moor", "wonder", 33, 77, 3),
    p("mo-bell", "Старый бронзовый колокольчик", "Находка · тишину не будит", "moor", "wonder", 76, 92, 4),
    p("mo-cairn", "Каменная пирамидка", "Находка · кто-то тоже был здесь", "moor", "wonder", 87, 58, 4),
  ],
};

export function roomPlantings(room: Room, total: number) {
  const list = ROOM_PLANTS[room];
  const count = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0;
  return list.flatMap((plant, index) => {
    const earned = count <= index ? 0 : Math.ceil((count - index) / list.length);
    return earned ? [{ ...plant, earned, copies: Math.min(3, earned) }] : [];
  });
}
export function roomRewardAt(room: Room, index: number): GardenPlant {
  const list = ROOM_PLANTS[room];
  const i = ((Math.trunc(index) % list.length) + list.length) % list.length;
  return list[i] ?? list[0]!;
}
/** Room opens when the previous room in ROOM_ORDER has ROOM_UNLOCK steps. */
export function isRoomOpen(room: Room, steps: Record<Room, number>): boolean {
  const i = ROOM_ORDER.indexOf(room);
  if (i <= 0) return true;
  const prev = ROOM_ORDER[i - 1]!;
  return isRoomOpen(prev, steps) && (steps[prev] ?? 0) >= ROOM_UNLOCK;
}


/** Front edges occlude only their own planting plane; nearer beds remain in front. */
export const POTAGER_BEDS = {
  a: { x: 9.77, y: 35.55, width: 33.53, height: 19.04, depth: 48 },
  b: { x: 37.5, y: 27.34, width: 38.35, height: 14.55, depth: 36 },
  c: { x: 31.77, y: 48.93, width: 36.13, height: 19.73, depth: 58 },
  d: { x: 76.17, y: 36.23, width: 11.91, height: 12.01, depth: 42 },
  e: { x: 65.1, y: 65.72, width: 20.25, height: 23.73, depth: 78 },
} as const;

/** Crowded beds and shelves gain rewards, not unbounded sprite offsets. */
export function visibleGardenCopies(room: Room, plant: GardenPlant, copies: number): number {
  return room === "pond" && plant.layer !== "water" && plant.layer !== "structure" ? Math.min(3, copies) : 1;
}


/** Authored soil/rock anchors: growth fills drifts, never a path or the spring. */
const DRIFT_ANCHORS: Partial<Record<GardenPlant["id"], [number, number][]>> = {
  "mo-deschampsia": [[65, 68], [77, 72], [56, 73], [87, 77], [68, 83]],
  "mo-molinia": [[50, 62], [60, 65], [74, 66], [48, 77], [81, 83]],
  "mo-sanguisorba": [[46, 68], [67, 73], [57, 80], [74, 79], [91, 85]],
  "mo-eryngium": [[54, 73], [71, 71], [80, 80], [49, 85], [63, 88]],
  "mo-eriophorum": [[45, 62], [56, 65], [63, 70], [43, 73], [77, 76]],
  "mo-anemone": [[62, 59], [72, 61], [82, 67], [58, 68], [88, 73]],
  "mo-sedge": [[52, 85], [62, 81], [73, 87], [85, 91], [58, 95]],
  "mo-heather": [[71, 89], [84, 86], [94, 82], [60, 91], [77, 96]],
  "mo-bilberry": [[58, 77], [69, 76], [76, 82], [89, 79], [53, 89]],
  "mo-cranberry": [[82, 89], [91, 88], [70, 93], [63, 94], [92, 96]],
  "mo-crowberry": [[92, 93], [83, 96], [96, 89], [75, 90], [66, 97]],
  "gr-sagina": [[47, 91], [36, 76], [47, 66], [25, 44], [24, 30]],
  "gr-leucobryum": [[42, 41], [12, 47], [82, 79], [52, 48], [86, 47]],
  "gr-sphagnum": [[57, 74], [78, 58], [85, 82], [46, 49], [91, 89]],
  "gr-marchantia": [[77, 45], [49, 47], [72, 73], [14, 40], [83, 51]],
};

export function gardenDriftInstances(room: Room, plant: GardenPlant, earned: number) {
  const anchors = (room === "moor" || room === "grotto") ? DRIFT_ANCHORS[plant.id] : undefined;
  const count = earned <= 1 ? 1 : earned === 2 ? 3 : 5;
  if (!anchors) return [{ ...plant, driftIndex: 0 }];
  return anchors.slice(0, count).map(([x, y], driftIndex) => ({
    ...plant, x, y, driftIndex,
    size: plant.size * Math.max(.6, Math.min(1.2, y / plant.y)),
  }));
}
