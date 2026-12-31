import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToken } from "@/lib/household";
import { getClothes, saveBox } from "@/lib/store";
import { boxContents } from "@/lib/box-actions";
import { toast } from "sonner";
import { Download, ImageDown, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { getPrinted, markPrinted } from "@/lib/printed";
import { FORMATS, MAX_CUSTOM_MM, boxQrUrl, drawSticker, isPreviewHost, printStickers, stickersPdf, stickersPng, type Format, type Sticker, type StickerContent, type StickerStyle } from "@/lib/stickers";
import type { HouseholdData } from "@/lib/household";

export const Route = createFileRoute("/stickers")({
  head: () => ({
    meta: [
      { title: "Наклейки · Топи Розитты" },
      { name: "description", content: "Наклейки с номером, цветом и группой сундука в PDF." },
      { property: "og:title", content: "Наклейки · Топи Розитты" },
      { property: "og:description", content: "Наклейки с номером, цветом и группой сундука в PDF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AppShell>{(d) => <Stickers d={d} />}</AppShell>,
});

function Stickers({ d }: { d: HouseholdData }) {
  const token = useToken();
  const wardrobe = useQuery({ queryKey: ["clothes", token], queryFn: () => getClothes({ data: { token: token ?? "" } }), enabled: !!token });
  const [printed, setPrinted] = useState<Set<string>>(new Set());
  const [sel, setSel] = useState<Set<string>>(() => new Set(d.boxes.map((b) => b.id)));
  useEffect(() => {
    const p = getPrinted();
    setPrinted(p);
    const fresh = d.boxes.filter((b) => !p.has(b.id)).map((b) => b.id);
    if (fresh.length && fresh.length < d.boxes.length) setSel(new Set(fresh));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const freshIds = d.boxes.filter((b) => !printed.has(b.id)).map((b) => b.id);
  const [qr, setQr] = useState(true);
  const [style, setStyle] = useState<StickerStyle>("brand");
  const [busy, setBusy] = useState(false);
  const [fid, setFid] = useState<Format["id"]>("a4");
  const [cw, setCw] = useState("60");
  const [ch, setCh] = useState("40");
  const [preview, setPreview] = useState("");
  const [content, setContent] = useState<StickerContent>("number");
  const [host, setHost] = useState("");
  useEffect(() => setHost(location.hostname), []);
  const qc = useQueryClient();
  /** Captions typed here: printed at once, written to the chest when the field is left. */
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const captionOf = (b: HouseholdData["boxes"][number]) => captions[b.id] ?? b.note ?? "";
  const saveCaption = async (b: HouseholdData["boxes"][number]) => {
    const text = (captions[b.id] ?? "").trim();
    if (captions[b.id] === undefined || text === (b.note ?? "").trim()) return;
    try {
      const items = d.items.filter((i) => i.box_id === b.id).map((i) => ({ name: i.name, kind: i.kind, author: i.author, needs_review: i.needs_review, for_sale: i.for_sale ?? false, category: i.category }));
      await saveBox({ data: { token: token ?? "", id: b.id, revision: b.revision, group_id: b.group_id, note: text, decide_by: b.decide_by, kid_size: b.kid_size, kid_season: b.kid_season, location: b.location, photos: b.photo_paths, items } });
      await qc.invalidateQueries({ queryKey: ["household", token] });
      toast.success(`Подпись сундука №${b.number} сохранена`);
    } catch (e) { toast.error(`Подпись не сохранилась: ${(e as Error).message}`); }
  };
  const gmap = Object.fromEntries(d.groups.map((g) => [g.id, g]));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const base = FORMATS.find((f) => f.id === fid) ?? { id: "a4" as const, w: 92, h: 62 };
  const tooBig = fid === "custom" && (Number(cw) > MAX_CUSTOM_MM || Number(ch) > MAX_CUSTOM_MM);
  const fmt: Format = fid === "custom" ? { id: "custom", w: Math.min(MAX_CUSTOM_MM, Math.max(20, Number(cw) || 60)), h: Math.min(MAX_CUSTOM_MM, Math.max(15, Number(ch) || 40)) } : { id: base.id, w: base.w, h: base.h };
  const list = (): Sticker[] =>
    d.boxes.filter((b) => sel.has(b.id)).map((b) => {
      const g = gmap[b.group_id ?? ""];
      return { number: b.number, groupName: g?.name ?? "Без группы", color: g?.color ?? "#dddddd", icon: g?.icon ?? "📦", url: qr ? boxQrUrl(location.origin, b.id) : undefined, items: boxContents(b.id, d.items, wardrobe.data ?? []), photo: b.photo_url, text: captionOf(b) };
    });
  useEffect(() => {
    const first = list()[0];
    if (!first) return setPreview("");
    let live = true;
    drawSticker(first, fmt.w, fmt.h, style, content).then((u) => live && setPreview(u));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fid, cw, ch, qr, sel, style, content, wardrobe.data, d, captions]);
  const run = async (fn: typeof stickersPdf) => {
    if (tooBig) { toast.error(`Слишком большая наклейка: максимум ${MAX_CUSTOM_MM}×${MAX_CUSTOM_MM} мм`); return; }
    setBusy(true);
    try {
      if (content === "list" && !wardrobe.data) throw new Error("Дождитесь загрузки гардероба — иначе опись будет неполной");
      await fn(list(), fmt, style, content); setPrinted(markPrinted([...sel]));
    } catch (e) { console.error(e); toast.error((e as Error).message || "Не получилось сделать наклейки"); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-3 pt-1">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl font-bold">Наклейки</h1>
        {d.boxes.length > 0 && <span className="text-xs text-muted-foreground">{fmt.w}×{fmt.h} мм · выбрано {sel.size}</span>}
      </div>
      {d.boxes.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 text-base text-foreground">Сначала соберите сундуки.</p>
      ) : (
        <>
          <div className="sticky top-14 z-10 -mx-1 rounded-2xl border border-border/60 bg-card/95 p-2.5 shadow-md backdrop-blur">
            {preview ? (
              <img src={preview} alt="Предпросмотр наклейки" className="mx-auto max-h-40 rounded-md sm:max-h-48" style={{ aspectRatio: `${fmt.w} / ${fmt.h}` }} />
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">Выберите сундук ниже, чтобы увидеть наклейку</p>
            )}
          </div>
          {qr && host && isPreviewHost(host) && (
            <p className="rounded-2xl border-2 border-warning bg-warning/20 p-3 text-sm">⚠️ Печатайте с боевого адреса сайта — иначе QR будет вести на временный адрес.</p>
          )}
          <div className="space-y-2.5 rounded-2xl bg-card p-3">
            <p className="text-xs font-medium text-muted-foreground">1. Содержимое</p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {([["number", "№ Номер"], ["text", "✏️ Подпись"], ["list", "📝 Список"], ["photo", "📷 Фото"]] as const).map(([id, l]) => (
                <button key={id} onClick={() => setContent(id)} className={`rounded-xl px-2 py-2 text-sm ${content === id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>{l}</button>
              ))}
            </div>
            {content === "text" && (
              <div className="space-y-2 border-l-2 border-primary pl-3">
                <p className="text-sm">Свой короткий текст вместо списка вещей, например «Детское 0–6 мес». По нему сундук находится в поиске. Без подписи напечатается номер.</p>
                {d.boxes.filter((b) => sel.has(b.id)).map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-sm">
                    <span className="w-12 shrink-0 font-display font-bold">№{b.number}</span>
                    <Input value={captionOf(b)} maxLength={80} placeholder="Подпись сундука" aria-label={`Подпись сундука №${b.number}`} className="h-10" onChange={(e) => setCaptions((c) => ({ ...c, [b.id]: e.target.value }))} onBlur={() => void saveCaption(b)} />
                  </label>
                ))}
              </div>
            )}
            <label className="flex items-center justify-between pt-0.5 text-sm">
              <span>QR-код на наклейке</span>
              <Switch checked={qr} onCheckedChange={setQr} />
            </label>
          </div>
          <div className="space-y-2.5 rounded-2xl bg-card p-3">
            <p className="text-xs font-medium text-muted-foreground">2. Размер</p>
            <div className="grid grid-cols-2 gap-1.5">
              {FORMATS.map((f) => (
                <button key={f.id} onClick={() => setFid(f.id)} className={`rounded-xl px-2.5 py-2 text-left text-xs font-medium ${fid === f.id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>{f.label}</button>
              ))}
            </div>
            {fid === "custom" && (
              <div className="flex items-center gap-2">
                <Input inputMode="numeric" value={cw} onChange={(e) => setCw(e.target.value)} className="h-10" aria-label="Ширина, мм" />
                <span>×</span>
                <Input inputMode="numeric" value={ch} onChange={(e) => setCh(e.target.value)} className="h-10" aria-label="Высота, мм" />
                <span className="text-sm text-muted-foreground">мм</span>
              </div>
            )}
            {tooBig && <p className="text-sm text-destructive">Максимум {MAX_CUSTOM_MM}×{MAX_CUSTOM_MM} мм — больше принтеры наклеек не печатают.</p>}
            <p className="pt-1 text-xs font-medium text-muted-foreground">3. Стиль</p>
            <div className="grid grid-cols-2 gap-1.5">
              {([["brand", "🐸 Фирменный", "цветная плашка"], ["simple", "⬜ Простой", "ч/б термопринтер"], ["emerald", "🌿 Изумрудный", "крафт + жабка"], ["cocoa", "🍫 Шоколад", "тёплый + жабка"]] as const).map(([id, l, hint]) => (
                <button key={id} onClick={() => setStyle(id)} className={`rounded-xl px-2.5 py-1.5 text-left text-xs ${style === id ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                  <span className="block font-medium">{l}</span><span className="block text-[11px] opacity-80">{hint}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 rounded-2xl bg-card p-3">
            <p className="text-xs font-medium text-muted-foreground">4. Какие сундуки</p>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setSel(new Set(freshIds))} className="min-h-9 rounded-full bg-secondary px-3 text-xs text-secondary-foreground">🆕 Новые · {freshIds.length}</button>
              <button onClick={() => setSel(new Set(d.boxes.map((b) => b.id)))} className="min-h-9 rounded-full bg-secondary px-3 text-xs text-secondary-foreground">Все · {d.boxes.length}</button>
              <button onClick={() => setSel(new Set())} className="min-h-9 rounded-full bg-secondary px-3 text-xs text-secondary-foreground">Снять</button>
            </div>
            {content === "list" && wardrobe.isPending && <p className="text-xs text-muted-foreground">Добавляю одежду в опись…</p>}
            {content === "list" && wardrobe.isError && <div className="flex items-center justify-between gap-2"><p className="text-xs text-destructive">Не удалось проверить гардероб.</p><Button size="sm" variant="outline" onClick={() => wardrobe.refetch()}>Повторить</Button></div>}
            <div className="grid grid-cols-2 gap-1.5">
              {d.boxes.map((b) => {
                const g = gmap[b.group_id ?? ""];
                return (
                  <button key={b.id} onClick={() => toggle(b.id)} className={`overflow-hidden rounded-xl border-2 bg-background text-left ${sel.has(b.id) ? "border-primary" : "border-transparent opacity-50"}`}>
                    <div className="truncate px-2 py-1 text-xs font-semibold" style={{ backgroundColor: g?.color ?? "transparent" }}>
                      {g ? `${g.icon} ${g.name}` : "Без группы"}
                    </div>
                    <div className="px-2 py-1.5 font-display text-2xl font-bold">№{b.number}</div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button className="h-14 rounded-2xl text-base" disabled={busy || sel.size === 0} onClick={() => run(stickersPdf)}>
              <Download className="h-5 w-5" /> {busy ? "Готовлю…" : `Скачать PDF (${sel.size})`}
            </Button>
            <Button variant="secondary" className="h-14 rounded-2xl text-base" disabled={busy || sel.size === 0} onClick={() => run(printStickers)}>
              <Printer className="h-5 w-5" /> Напечатать
            </Button>
            <Button variant="outline" className="col-span-2 h-12 rounded-2xl" disabled={busy || sel.size === 0} onClick={() => run(stickersPng)}>
              <ImageDown className="h-5 w-5" /> Скачать PNG — для приложения принтера
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
