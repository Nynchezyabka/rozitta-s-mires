import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { HouseConnect } from "@/components/HouseConnect";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/devices")({
 head: () => ({ meta: [{ title: "Мои устройства · Топи Розитты" }, { name: "description", content: "Откройте один дом на телефоне и компьютере по QR-коду." }, { property: "og:title", content: "Мои устройства · Топи Розитты" }, { property: "og:description", content: "Подключите другое устройство к своему дому." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
 component: () => <AppShell>{(d, token) => <Devices token={token} name={d.household.name} />}</AppShell>,
});
function Devices({ token, name }: { token: string; name: string }) {
 const [qr, setQr] = useState("");
 const [link, setLink] = useState("");
 const [mode, setMode] = useState<"show" | "scan">("show");
 useEffect(() => { const value = `${location.origin}/join/${token}`; setLink(value); void QRCode.toDataURL(value, { width: 480, margin: 2 }).then(setQr); }, [token]);
 return <div className="space-y-4 pt-3"><h1 className="font-display text-2xl">Мои устройства</h1><p>Один дом — на телефоне и компьютере.</p>
 <div className="grid gap-2 sm:flex sm:flex-wrap"><Button variant={mode === "show" ? "secondary" : "outline"} onClick={() => setMode("show")}>Показать QR этого дома</Button><Button variant={mode === "scan" ? "secondary" : "outline"} onClick={() => setMode("scan")}>Подключить другой дом</Button></div>
 <section className="space-y-3 rounded-3xl bg-card p-5">{mode === "show" ? <><h2 className="font-semibold">{name}</h2><p className="text-sm">На новом устройстве выберите «Мой дом уже есть» и отсканируйте этот QR.</p>{qr && <img src={qr} alt="QR для подключения к дому" width={480} height={480} className="mx-auto w-64 max-w-full rounded-xl" />}<p className="text-sm text-muted-foreground">Ключ дома: <span className="block break-all font-mono">{token}</span></p><Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(link); toast.success("Ссылка скопирована"); } catch { toast.error("Не удалось скопировать — можно переписать ключ дома"); } }}>Скопировать ссылку</Button><p className="text-sm text-warning">Код и ключ дают полный доступ к дому. Не публикуйте их.</p><p className="text-sm text-muted-foreground">Опись общая: обновите страницу, чтобы увидеть последние правки. Фото отправляются отдельно в «Копия и обновления». Сад и настройки остаются на устройстве; их можно перенести с копией.</p></> : <HouseConnect />}</section>
 </div>;
}
