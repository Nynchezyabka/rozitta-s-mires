import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Pencil, Settings2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ROOMS, DEFAULT_ROOMS, getShownRooms, setShownRooms, setRoomName, roomTitle, useRoomNames, inRoom, type Room } from "@/lib/rooms";
import { getThings } from "@/lib/store";
import type { HouseholdData } from "@/lib/household";

const T = "Дом · Топи Розитты";
const D = "Комнаты дома: какие сундуки стоят в фонотеке, мастерской, детской или гараже.";
export const Route = createFileRoute("/house")({
  head: () => ({ meta: [
    { title: T }, { name: "description", content: D }, { property: "og:title", content: T },
    { property: "og:description", content: D }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: HouseLayout,
});

function HouseLayout() {
  const m = useMatchRoute();
  if (m({ to: "/house/$space" })) return <Outlet />;
  return <AppShell>{(d) => <House d={d} />}</AppShell>;
}

export const thingsQuery = (token: string) => ({ queryKey: ["things", token], queryFn: () => getThings({ data: { token } }) });

function House({ d }: { d: HouseholdData }) {
  const [shown, setShown] = useState<string[]>(DEFAULT_ROOMS);
  const [edit, setEdit] = useState(false);
  const [names, setNames] = useRoomNames();
  const [renaming, setRenaming] = useState<Room | null>(null);
  const [draftName, setDraftName] = useState("");
  useEffect(() => setShown(getShownRooms()), []);
  const toggle = (k: string) => { const next = shown.includes(k) ? shown.filter((x) => x !== k) : [...shown, k]; setShown(next); setShownRooms(next); };
  const openRename = (r: Room) => { setRenaming(r); setDraftName(roomTitle(r, names)); };
  const saveRename = (value: string) => { if (!renaming) return; setNames(setRoomName(renaming.key, value === renaming.title ? "" : value)); setRenaming(null); };
  const rooms = edit ? ROOMS : ROOMS.filter((r) => shown.includes(r.key) || r.key === "other");
  return (
    <div className="space-y-4 pt-2">
      <h1 className="font-display text-xl text-primary">🏚 Комнаты дома</h1>
      <p className="text-base text-foreground">{edit ? "Отметьте нужные комнаты и при желании переименуйте их под себя." : "Сундук попадает в комнату по полю «Где стоит»."}</p>
      <Button variant={edit ? "default" : "outline"} className="h-11 w-full" onClick={() => setEdit(!edit)}><Settings2 />{edit ? "Готово" : "Мои комнаты: выбрать"}</Button>
      <div className="grid grid-cols-2 gap-3">
        {rooms.map((r) => {
          const n = inRoom(r, d.boxes, names).length;
          const on = shown.includes(r.key) || r.key === "other";
          const title = roomTitle(r, names);
          const body = (
            <>
              {r.img ? <img src={r.img} alt="" width={640} height={640} loading="lazy" className="pixel h-20 w-20 object-contain" /> : <span className="flex h-20 items-center text-5xl" aria-hidden>{r.icon}</span>}
              <span className="text-sm font-semibold">{title}</span>
              <span className="text-xs text-muted-foreground">{edit ? (on ? "✓ показывать" : "скрыта") : n ? `${n} сундук.` : r.hint}</span>
            </>
          );
          const cls = `flex flex-col items-center gap-1 rounded-2xl border-2 bg-card p-3 text-center transition ${edit && !on ? "border-muted opacity-50" : "border-primary/40 hover:border-accent"}`;
          return edit
            ? (
              <div key={r.key} className="relative flex">
                <button type="button" disabled={r.key === "other"} aria-pressed={on} onClick={() => toggle(r.key)} className={`${cls} w-full`}>{body}</button>
                {r.key !== "other" && (
                  <button type="button" aria-label={`Переименовать «${title}»`} onClick={() => openRename(r)} className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )
            : <Link key={r.key} to="/house/$space" params={{ space: r.key }} className={cls}>{body}</Link>;
        })}
      </div>
      <Dialog open={!!renaming} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Название комнаты</DialogTitle></DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); saveRename(draftName); }} className="space-y-3">
            <Input value={draftName} onChange={(e) => setDraftName(e.target.value)} maxLength={40} placeholder={renaming?.title} autoFocus />
            <DialogFooter className="gap-2 sm:justify-between">
              {renaming && names[renaming.key] ? <Button type="button" variant="ghost" onClick={() => saveRename("")}>Вернуть «{renaming.title}»</Button> : <span />}
              <Button type="submit">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
