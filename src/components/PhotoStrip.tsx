import { useRef, useState } from "react";
import { ArrowUp, Camera, ImagePlus, Loader2, Pencil, RotateCw, Trash2 } from "lucide-react";
import { compressImage } from "@/lib/household";
import { MAX_PHOTOS } from "@/lib/store";
import { makeCover, rotatePhoto } from "@/lib/photo-edit";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

/** Photos of one chest: outside, inside, layers. First is the cover. Values are data: URLs (new) or storage paths (saved). */
export function PhotoStrip({ value, onChange, urlOf }: { value: string[]; onChange: (v: string[]) => void; urlOf?: (v: string) => string | undefined }) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [turning, setTurning] = useState<number | null>(null);
  const src = (v: string) => (v.startsWith("data:") ? v : urlOf?.(v) ?? "");
  const add = async (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - value.length;
    if (files.length > room) toast(`Помещается ещё ${room} фото — остальные не добавлены`);
    try {
      const imgs = await Promise.all([...files].slice(0, room).map((f) => compressImage(f)));
      onChange([...value, ...imgs]);
    } catch {
      toast.error("Не получилось открыть фото. Попробуйте другой снимок.");
    }
  };
  const rotate = async (i: number) => {
    const from = src(value[i] ?? "");
    if (!from) { toast.error("Фото ещё не загрузилось — повернуть не получится"); return; }
    setTurning(i);
    try {
      const turned = await rotatePhoto(from);
      onChange(value.map((v, j) => (j === i ? turned : v)));
    } catch {
      toast.error("Не получилось повернуть фото");
    } finally {
      setTurning(null);
    }
  };
  const tool = "h-9 w-9 rounded-lg bg-background text-foreground shadow-md hover:bg-background";
  return (
    <section className="space-y-2 rounded-2xl bg-card p-3" aria-label="Фотографии">
      <div>
        <h2 className="font-semibold">Фотографии</h2>
        <p className="text-sm text-foreground/80">{value.length} из {MAX_PHOTOS} · главная — обложка сундука</p>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((v, i) => (
          <div key={v.slice(-40) + i} className={`relative aspect-square overflow-hidden rounded-xl border-2 bg-muted ${i === 0 ? "border-primary" : "border-border"}`}>
            {src(v) ? <img src={src(v)} alt={`Фото ${i + 1}`} className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-xs text-foreground/80">нет связи</span>}
            {i === 0 && <span className="absolute left-1 top-1 rounded-md bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">Главная</span>}
            {turning === i && <span className="absolute inset-0 grid place-items-center bg-background/70"><Loader2 className="h-6 w-6 animate-spin" /></span>}
            <div className="absolute bottom-1 right-1 flex gap-1">
              <Button type="button" variant="secondary" size="icon" aria-label={`Повернуть фото ${i + 1}`} disabled={turning !== null} onClick={() => void rotate(i)} className={tool}><RotateCw /></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="secondary" size="icon" aria-label={`Действия с фото ${i + 1}`} className={tool}><Pencil /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {i > 0 && <DropdownMenuItem onSelect={() => onChange(makeCover(value, i))}><ArrowUp /> Сделать главным</DropdownMenuItem>}
                  <DropdownMenuItem onSelect={() => void rotate(i)}><RotateCw /> Повернуть</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onChange(value.filter((_, j) => j !== i))}><Trash2 /> Удалить</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
        {value.length < MAX_PHOTOS && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" className="flex aspect-square h-auto w-full flex-col items-center justify-center gap-1 whitespace-normal rounded-xl border-2 border-dashed border-primary/60 bg-background text-sm text-foreground">
                <Camera className="h-6 w-6" /> Добавить
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => camera.current?.click()}><Camera /> Снять на камеру</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => gallery.current?.click()}><ImagePlus /> Выбрать из галереи</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <p className="text-sm text-foreground/80">«Добавить» сохраняет снимки коробки и содержимого. Список вещей не меняется.</p>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
    </section>
  );
}
