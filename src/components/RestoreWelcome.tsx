import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { parseBackup, applyBackup, type Backup } from "@/lib/restore";
import { createHousehold } from "@/lib/store";
import { setToken } from "@/lib/household";

export function RestoreWelcome() {
 const file = useRef<HTMLInputElement>(null);
 const [pending, setPending] = useState<Backup | null>(null);
 const [name, setName] = useState("Дом из копии");
 const [busy, setBusy] = useState(false);
 const [progress, setProgress] = useState("");
 const [created, setCreated] = useState<string | null>(null);
 const restore = async () => {
  if (!pending) return;
  if (!confirm("Создать отдельный дом из копии? Старые QR-наклейки относятся к прежнему дому. Фотографии и гардероб в этой копии не восстанавливаются.")) return;
  setBusy(true);
  try {
   const token = created ?? (await createHousehold({ data: { name } })).token; setCreated(token);
   // New independent copy: keep numbers, remap chest ids to avoid collisions with the original home.
   const ids = Object.fromEntries(pending.boxes.map((b) => [b.id, crypto.randomUUID()]));
   const copy: Backup = { ...pending, boxes: pending.boxes.map((b) => ({ ...b, id: ids[b.id]! })), items: pending.items.map((i) => ({ ...i, box_id: ids[i.box_id] ?? i.box_id })) };
   await applyBackup(token, copy, (n, t) => setProgress(`Восстанавливаю ${n} из ${t}…`), true);
   setToken(token); toast.success("Дом из копии восстановлен");
  } catch (e) { toast.error((e as Error).message); }
  finally { setBusy(false); }
 };
 return <div className="space-y-3"><h2 className="font-semibold">У меня есть резервная копия</h2><p className="text-sm text-muted-foreground">Для доступа к прежнему дому лучше подключиться по QR или ключу. Файл восстанавливает опись и заметки в отдельный дом, без фото и гардероба. Если в копию включены сад и профиль здоровья, они тоже перенесутся.</p>
 <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setPending(parseBackup(await f.text())); } catch (err) { toast.error((err as Error).message); } e.target.value = ""; }} />
 <Button variant="outline" className="w-full" disabled={busy} onClick={() => file.current?.click()}>Восстановить из файла</Button>
 {pending && <><p>{pending.boxes.length} сундуков, {pending.items.length} вещей, {pending.notes.length} заметок.</p><label className="block">Название нового дома<Input value={name} onChange={(e) => setName(e.target.value)} /></label><Button disabled={busy} className="w-full" onClick={() => void restore()}>{busy ? progress || "Создаю…" : "Создать дом из копии"}</Button></>}
 {created && !busy && <Button variant="outline" onClick={() => setToken(created)}>Открыть частично восстановленный дом</Button>}
 </div>;
}
