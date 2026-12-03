import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudUpload, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { automaticPhotos, listPhotos } from "@/lib/local-photos";
import { syncBoxPhotos } from "@/lib/store";

export function PhotoSync({ token }: { token: string }) {
  const [count, setCount] = useState(0);
  const [auto, setAuto] = useState(false);
  const [status, setStatus] = useState("");
  const qc = useQueryClient();
  const refresh = async () => setCount((await listPhotos(token)).filter((b) => !b.boxId.startsWith("draft:")).reduce((n, b) => n + Object.keys(b.images).length, 0));
  useEffect(() => {
    setAuto(automaticPhotos()); void refresh();
    const update = () => { void refresh(); };
    window.addEventListener("rozitta-photos-synced", update);
    return () => window.removeEventListener("rozitta-photos-synced", update);
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  const sync = async () => {
    setStatus("Подключаюсь…");
    try { await syncBoxPhotos(token, setStatus); await qc.invalidateQueries({ queryKey: ["household", token] }); toast.success("Фото отправлены в хранилище дома"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Фото остались на устройстве"); }
    finally { setStatus(""); await refresh(); }
  };
  return <section className="space-y-3 border-t border-border bg-card/90 p-3">
    <h2 className="font-semibold">Фото на этом устройстве · {count}</h2>
    <p className="text-sm text-muted-foreground">Новые снимки сундуков сначала сохраняются в этом браузере. «Отправить фото» копирует их в закрытое облачное хранилище этого дома: снимки станут доступны с его ссылкой-ключом на других устройствах и не потеряются при смене телефона. Это не публикация в интернете.</p>
    <p className="text-sm text-muted-foreground">Списки вещей, места и группы уже записываются в хранилище дома при сохранении. Распознавание отдельно отправляет фото выбранному ИИ, кроме локальной модели. Неотправленные снимки могут потеряться при очистке данных браузера.</p>
    <Button disabled={!count || !!status} onClick={() => void sync()} className="w-full"><CloudUpload className="h-4 w-4" />{status || "Отправить фото в облако"}</Button>
    <label className="flex items-center justify-between gap-3 text-sm"><span>Отправлять новые фото автоматически в фоне</span><Switch checked={auto} onCheckedChange={(v) => { setAuto(v); localStorage.setItem("rozitta-auto-photos", v ? "yes" : "no"); }} /></label>
    <p className="text-xs text-muted-foreground">По умолчанию выключено. Фоновая отправка идёт, пока приложение открыто; при ошибке снимки остаются здесь для повторной отправки.</p>
    <Button variant="outline" disabled={!count || !!status} className="w-full" onClick={async () => {
      const batches = (await listPhotos(token)).filter((b) => !b.boxId.startsWith("draft:"));
      const { zipSync, strToU8 } = await import("fflate");
      const files: Record<string, Uint8Array> = { "photos.json": strToU8(JSON.stringify(batches.map(({ boxId, paths }) => ({ boxId, paths })))) };
      for (const b of batches) for (const [path, image] of Object.entries(b.images)) files[`${b.boxId}/${path.slice(6)}.jpg`] = Uint8Array.from(atob(image.split(",")[1] ?? ""), (c) => c.charCodeAt(0));
      const bytes = zipSync(files);
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: "application/zip" }));
      const a = document.createElement("a"); a.href = url; a.download = "rozitta-local-photos.zip"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }}><Download className="h-4 w-4" />Скачать локальные фото (ZIP)</Button>
  </section>;
}