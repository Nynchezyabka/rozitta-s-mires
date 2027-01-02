import { BoxCard } from "@/components/BoxCard";
import { tagColor } from "@/lib/tags";
import { normSearch, matchesAll } from "@/lib/search";
import { DueBadge, LocationPath } from "@/components/BoxBits";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ROOMS, roomForLocation, roomTitle, useRoomNames } from "@/lib/rooms";
import { useQueries } from "@tanstack/react-query";
import { householdQuery, setToken, useHouses, useToken } from "@/lib/household";
import { Search, Plus } from "lucide-react";
import { BoxDecisions } from "@/components/BoxDecisions";
import { boxContents } from "@/lib/box-actions";
import { AppShell } from "@/components/AppShell";
import { GroupChip } from "@/components/GroupChip";
import { Input } from "@/components/ui/input";
import { RozittaBubble } from "@/components/RozittaBubble";
import type { HouseholdData } from "@/lib/household";
import cabbage from "@/assets/cabbage.webp";
import rozitta from "@/assets/rozitta.webp";
import { getClothes, getThings } from "@/lib/store";
import { matchesCloth, STATUSES } from "@/lib/wardrobe";
import { findQuickNotes, findHomeNotes } from "@/lib/note-search";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Тайные Хроники Топей Розитты — что в каком сундуке" },
      { name: "description", content: "Волшебная опись всего дома: сундуки, шкафы, книги, растения. Фото — и Розитта сама запишет, что внутри." },
      { property: "og:title", content: "Тайные Хроники Топей Розитты — что в каком сундуке" },
      { property: "og:description", content: "Волшебная опись всего дома: сундуки, шкафы, книги, растения. Фото — и Розитта сама запишет, что внутри." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <AppShell>{(d) => <Home d={d} />}</AppShell>,
});

function Home({ d }: { d: HouseholdData }) {
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  // ярлык на иконке «Найти» ставит курсор в поиск: /?go=search
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.get("go") !== "search") return;
    u.searchParams.delete("go");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    searchRef.current?.focus();
  }, []);
  const [groupFilter, setGroupFilter] = useState<string | null>(null);
  const gmap = useMemo(() => Object.fromEntries(d.groups.map((g) => [g.id, g])), [d.groups]);
  const itemsByBox = useMemo(() => {
    const m: Record<string, typeof d.items> = {};
    for (const it of d.items) (m[it.box_id] ??= []).push(it);
    return m;
  }, [d.items]);
  const query = normSearch(q);
  const hits = query ? d.items.filter((it) => matchesAll(`${it.name} ${it.author ?? ""} ${it.category ?? ""}`, query)) : [];
  const [roomFilter, setRoomFilter] = useState<string | null>(null);
  const [roomNames] = useRoomNames();
  const roomOf = useMemo(() => Object.fromEntries(d.boxes.map((b) => [b.id, roomForLocation(b.location, roomNames)?.key ?? "other"])), [d.boxes, roomNames]);
  const roomChips = ROOMS.map((r) => ({ r, n: d.boxes.filter((b) => roomOf[b.id] === r.key).length })).filter((x) => x.n > 0);
  const boxes = d.boxes.filter((b) => {
    if (groupFilter && b.group_id !== groupFilter) return false;
    if (roomFilter && roomOf[b.id] !== roomFilter) return false;
    if (!query) return true;
    return String(b.number) === query || matchesAll(`${b.note ?? ""} ${b.kid_size ?? ""} ${b.kid_season ?? ""} ${b.location ?? ""} ${gmap[b.group_id ?? ""]?.name ?? ""}`, query);
  });
  const token = useToken();
  const others = useHouses().filter((t) => t !== token);
  const otherData = useQueries({ queries: others.map((t) => ({ ...householdQuery(t), staleTime: 60_000 })) });
  const otherHits = query ? otherData.flatMap((r, i) => {
    const od = r.data;
    if (!od) return [];
    const bx = Object.fromEntries(od.boxes.map((b) => [b.id, b]));
    return od.items.filter((it) => bx[it.box_id] && matchesAll(`${it.name} ${it.author ?? ""} ${it.category ?? ""}`, query))
      .flatMap((it) => {
        const b = bx[it.box_id];
        const t = others[i];
        return b && t ? [{ it, b, house: od.household.name, t }] : [];
      });
  }) : [];
  const boxById = Object.fromEntries(d.boxes.map((b) => [b.id, b]));
  const searchHouses = token ? [token, ...others] : [];
  const wardrobes = useQueries({ queries: searchHouses.map((t, i) => ({ queryKey: ["clothes", t], queryFn: () => getClothes({ data: { token: t } }), enabled: i === 0 || !!query, staleTime: 60_000 })) });
  const clothHits = query ? wardrobes.flatMap((r, i) => {
    const t = searchHouses[i];
    if (!t) return [];
    const home = i === 0 ? d : otherData[i - 1]?.data;
    return (r.data ?? []).flatMap((c) => {
      const box = home?.boxes.find((b) => b.id === c.box_id);
      return matchesCloth(c, query, box?.location ?? "") ? [{ c, box, t, house: i === 0 ? "" : home?.household.name ?? "Другой дом" }] : [];
    });
  }) : [];
  const wardrobePending = wardrobes.some((r) => r.isPending);
  const wardrobeError = wardrobes.some((r) => r.isError);
  const currentClothes = wardrobes[0]?.data ?? [];
  const quickNotes = useQueries({ queries: searchHouses.map((t) => ({
    queryKey: ["things", t], queryFn: () => getThings({ data: { token: t } }), enabled: !!query, staleTime: 60_000,
  })) });
  const quickNoteHits = query ? quickNotes.flatMap((r, i) => {
    const t = searchHouses[i];
    if (!t) return [];
    const home = i === 0 ? d : otherData[i - 1]?.data;
    return findQuickNotes(r.data ?? [], query).map((hit) => ({ ...hit, t, house: i === 0 ? "" : home?.household.name ?? "Другой дом" }));
  }) : [];
  const homeNoteHits = query ? searchHouses.flatMap((t, i) => {
    const home = i === 0 ? d : otherData[i - 1]?.data;
    return findHomeNotes(home?.notes ?? [], query).map((note) => ({ note, t, house: i === 0 ? "" : home?.household.name ?? "Другой дом" }));
  }) : [];
  const notesPending = !!query && quickNotes.some((r) => r.isPending);
  const notesError = quickNotes.some((r) => r.isError);
  const otherPending = !!query && otherData.some((r) => r.isPending);
  const otherError = otherData.some((r) => r.isError);

  return (
    <div className="space-y-5 pt-2">
      <RozittaBubble />
      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Где мои… (вещь, номер сундука)" className="h-14 rounded-2xl bg-card pl-12 text-base" />
      </div>

      {query && (
        <section className="space-y-2">
          {wardrobePending && <p className="text-sm text-muted-foreground">Ищу также в гардеробе…</p>}
          {wardrobeError && <p className="text-sm text-destructive">Гардероб не удалось проверить — попробуйте ещё раз.</p>}
          {notesPending && <p className="text-sm text-muted-foreground">Ищу также в заметках…</p>}
          {notesError && <p className="text-sm text-destructive">Быстрые заметки не удалось проверить — попробуйте ещё раз.</p>}
          {otherPending && <p className="text-sm text-muted-foreground">Проверяю другие дома…</p>}
          {otherError && <p className="text-sm text-destructive">Не все дома удалось проверить — попробуйте ещё раз.</p>}
          {clothHits.length > 0 && <h2 className="text-sm font-semibold text-muted-foreground">👗 Гардероб: {clothHits.length}</h2>}
          {clothHits.slice(0, 30).map(({ c, box, t, house }) => <Link key={`${t}-${c.id}`} to="/wardrobe" search={{ item: c.id }} onClick={() => { if (t !== token) setToken(t); }} className="flex min-w-0 items-center gap-3 rounded-lg border-2 border-border bg-card p-3">
            {c.photo_url ? <img src={c.photo_url} alt="" className="h-14 w-14 shrink-0 rounded-md object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center bg-muted text-2xl">👗</span>}
            <span className="min-w-0 flex-1"><span className="block break-words font-medium">{c.name}</span><span className="block text-xs text-muted-foreground">{[c.owner, c.size, c.category, c.color].filter(Boolean).join(" · ")}</span>{house && <span className="block text-xs text-accent">🏠 {house}</span>}<span className="block text-xs text-muted-foreground">{[c.box_id ? (box ? `📦 Сундук №${box.number}${box.location ? ` · ${box.location}` : ""}` : "📦 Сундук недоступен") : (c.location ? "" : STATUSES.find((s) => s.id === c.status)?.label ?? "Место не указано"), c.location ? `📍 ${c.location}` : ""].filter(Boolean).join(" · ")}</span></span>
          </Link>)}
          <h2 className="text-sm font-semibold text-muted-foreground">Вещи: {hits.length}</h2>
          {hits.slice(0, 30).map((it) => {
            const b = boxById[it.box_id];
            return (
              <Link key={it.id} to="/box/$id" params={{ id: it.box_id }} className="flex items-center justify-between rounded-2xl bg-card p-3">
                <span>
                  {it.kind === "book" ? "📖 " : ""}
                  {it.name}
                  {it.author && <span className="text-muted-foreground"> — {it.author}</span>}
                  {it.category && <span className="ml-2 rounded-full px-2 py-0.5 text-xs text-background" style={{ backgroundColor: tagColor(it.category) }}>{it.category}</span>}
                </span>
                <span className="ml-2 shrink-0 text-right">
                  <span className="block font-display text-lg font-bold">№{b?.number}</span>
                  {b?.location && <span className="block max-w-40 truncate text-xs text-muted-foreground">📍 {b.location}</span>}
                </span>
              </Link>
            );
          })}
          {otherHits.length > 0 && <h2 className="pt-2 text-sm font-semibold text-muted-foreground">В других домах: {otherHits.length}</h2>}
          {otherHits.slice(0, 30).map(({ it, b, house, t }) => (
            <Link key={it.id} to="/box/$id" params={{ id: it.box_id }} onClick={() => setToken(t)} className="flex items-center justify-between rounded-2xl border border-dashed border-primary/40 bg-card p-3">
              <span>{it.name}<span className="block text-xs text-accent">🏠 {house}</span></span>
              <span className="ml-2 shrink-0 text-right">
                <span className="block font-display text-lg font-bold">№{b.number}</span>
                {b.location && <span className="block max-w-40 truncate text-xs text-muted-foreground">📍 {b.location}</span>}
              </span>
            </Link>
          ))}
          {hits.length > 30 && <p className="text-center text-sm text-muted-foreground">Показаны первые 30 из {hits.length} — уточните запрос</p>}
          {quickNoteHits.length > 0 && <h2 className="pt-2 text-sm font-semibold text-muted-foreground">Быстрые заметки: {quickNoteHits.length}</h2>}
          {quickNoteHits.slice(0, 30).map(({ note, room, t, house }) => (
            <Link key={`${t}-${note.id}`} to="/house/$space" params={{ space: room.key }} hash={`quick-note-${note.id}`} onClick={() => { if (t !== token) setToken(t); }} className="block min-w-0 rounded-2xl bg-card p-3">
              <span className="block break-words font-medium">{note.title}</span>
              <span className="block text-xs text-muted-foreground">{room.icon} {roomTitle(room, roomNames)}</span>
              {house && <span className="block text-xs text-accent">🏠 {house}</span>}
            </Link>
          ))}
          {homeNoteHits.length > 0 && <h2 className="pt-2 text-sm font-semibold text-muted-foreground">Заметки гримуара: {homeNoteHits.length}</h2>}
          {homeNoteHits.slice(0, 30).map(({ note, t, house }) => (
            <Link key={`${t}-${note.id}`} to="/grimoire" search={{ note: note.id }} onClick={() => { if (t !== token) setToken(t); }} className="block min-w-0 rounded-2xl bg-card p-3">
              <span className="block break-words font-medium">{note.title || "Без названия"}</span>
              <span className="line-clamp-2 break-words text-sm text-muted-foreground">{note.body}</span>
              {house && <span className="block text-xs text-accent">🏠 {house}</span>}
            </Link>
          ))}
        </section>
      )}

      {!query && token && <BoxDecisions d={d} token={token} />}

      {!query && d.boxes.length === 0 && (
        <Link to="/new" className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-primary/40 bg-card p-10 text-center">
          <img src={rozitta} alt="" className="pixel bob h-28 w-28" />
          <span className="font-display text-sm leading-relaxed text-primary">Первый сундук</span>
          <span className="text-muted-foreground">Розитта ждёт: сфотографируйте открытый сундук — она сама разберёт, что внутри</span>
        </Link>
      )}

      {query && hits.length === 0 && otherHits.length === 0 && clothHits.length === 0 && quickNoteHits.length === 0 && homeNoteHits.length === 0 && !wardrobePending && !wardrobeError && !notesPending && !notesError && !otherPending && !otherError && boxes.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-card p-5 text-center text-base text-foreground">
          <img src={cabbage} alt="" className="pixel h-16 w-16" />
          Розитта перерыла всё болото — такого нет
        </div>
      )}

      {roomChips.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Комнаты">
          <button onClick={() => setRoomFilter(null)} className={`shrink-0 rounded-full px-3 py-1 text-sm ${!roomFilter ? "bg-primary text-primary-foreground" : "bg-card"}`}>🏠 Все комнаты</button>
          {roomChips.map(({ r, n }) => (
            <button key={r.key} onClick={() => setRoomFilter(roomFilter === r.key ? null : r.key)} className={`shrink-0 rounded-full px-3 py-1 text-sm ${roomFilter === r.key ? "bg-primary text-primary-foreground" : "bg-card"}`}>
              {r.icon} {roomTitle(r, roomNames)} · {n}
            </button>
          ))}
        </div>
      )}
      {d.boxes.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setGroupFilter(null)} className={`shrink-0 rounded-full px-3 py-1 text-sm ${!groupFilter ? "bg-foreground text-background" : "bg-card"}`}>
            Все · {d.boxes.length}
          </button>
          {d.groups.map((g) => {
            const n = d.boxes.filter((b) => b.group_id === g.id).length;
            if (!n) return null;
            return (
              <button key={g.id} onClick={() => setGroupFilter(g.id)} className={`shrink-0 rounded-full px-3 py-1 text-sm ${groupFilter === g.id ? "bg-foreground text-background" : "bg-card"}`}>
                {g.icon} {g.name} · {n}
              </button>
            );
          })}
          <Link to="/groups" aria-label="Изменить группы" className="shrink-0 rounded-full bg-card px-3 py-1 text-sm text-muted-foreground">✏️ группы</Link>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {!query && d.boxes.length > 0 && (
          <Link to="/new" className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/50 bg-card/70 p-4 text-center">
            <Plus className="h-10 w-10 text-primary" />
            <span className="font-display text-xs leading-relaxed text-primary">Новый сундук</span>
            <span className="text-xs text-muted-foreground">сфотографировать и записать</span>
          </Link>
        )}
        {boxes.map((b) => {
          const g = gmap[b.group_id ?? ""];
          const its = itemsByBox[b.id] ?? [];
          const clothingCount = currentClothes.filter((c) => c.box_id === b.id).length;
          const contents = boxContents(b.id, d.items, currentClothes);
          return (
            <BoxCard key={b.id} token={token ?? ""} id={b.id} number={b.number} className="block overflow-hidden rounded-2xl bg-card shadow-sm">
              <div className="h-2" style={{ backgroundColor: g?.color ?? "transparent" }} />
              {b.photo_url ? <img src={b.photo_url} alt="" className="aspect-[4/3] w-full object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center bg-muted text-4xl">{g?.icon ?? "🐸"}</div>}
              <div className="space-y-1 p-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl font-bold">№{b.number}</span>
                  {its.some((i) => i.needs_review) && <span className="rounded bg-warning/40 px-1.5 text-xs">проверить</span>}
                </div>
                <GroupChip g={g} />
                {b.note?.trim() && <p className="line-clamp-2 break-words text-sm font-medium">{b.note.trim()}</p>}
                {(b.for_sale || its.some((i) => i.for_sale)) && <span className="inline-block rounded-full bg-warning/20 px-2 py-1 text-xs text-warning">💰 {b.for_sale ? "На продажу целиком" : "Есть вещи на продажу"}</span>}
                <LocationPath value={b.location} />
                <DueBadge date={b.decide_by} />
                {clothingCount > 0 && <p className="text-xs text-muted-foreground">{its.length > 0 ? `Предметы: ${its.length} · ` : ""}👗 Одежда: {clothingCount}</p>}
                <p className="line-clamp-2 text-sm text-muted-foreground">{contents.join(", ") || (wardrobes[0]?.isPending ? "Проверяю содержимое…" : wardrobes[0]?.isError ? "Гардероб не удалось проверить" : "Пусто")}</p>
              </div>
            </BoxCard>
          );
        })}
      </section>
    </div>
  );
}
