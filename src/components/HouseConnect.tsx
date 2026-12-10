import { useState } from "react";
import { toast } from "sonner";
import { Camera } from "./QrScanner";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { houseKey } from "@/lib/device-link";
import { getHousehold } from "@/lib/store";
import { setToken } from "@/lib/household";

export function HouseConnect() {
  const [text, setText] = useState("");
  const [scan, setScan] = useState(false);
  const [busy, setBusy] = useState(false);
  const join = async (value: string) => {
    const token = houseKey(value);
    if (!token) { toast.error("Нужен QR дома, ссылка-приглашение или ключ дома — не наклейка сундука."); return; }
    setScan(false); setBusy(true);
    try { await getHousehold({ data: { token } }); setToken(token); toast.success("Дом подключён"); }
    catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  return <div className="space-y-3">
    <p className="text-sm text-muted-foreground">На другом устройстве откройте «Мои устройства» и покажите QR дома.</p>
    <Button variant="outline" className="h-12 w-full" disabled={busy} onClick={() => setScan(!scan)}>{scan ? "Закрыть камеру" : "Отсканировать QR дома"}</Button>
    {scan && <Camera onDone={() => setScan(false)} onText={(value) => void join(value)} />}
    <label className="block space-y-1"><span className="text-sm">Ссылка или ключ дома</span><Input id="connect-house-key" value={text} onChange={(e) => setText(e.target.value)} /></label>
    <Button disabled={busy || !text.trim()} className="w-full" onClick={() => void join(text)}>{busy ? "Проверяю…" : "Подключить дом"}</Button>
  </div>;
}
