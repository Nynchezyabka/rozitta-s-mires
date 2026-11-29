import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { setToken, type HouseholdData } from "@/lib/household";
import { HouseSwitcher } from "@/components/HouseSwitcher";
import { Input } from "@/components/ui/input";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAddress, setAddress } from "@/lib/store";

export const Route = createFileRoute("/family")({
  head: () => ({
    meta: [
      { title: "Семья и дом · Топи Розитты" },
      { name: "description", content: "Пригласите родных по ссылке или QR-коду — без почты и паролей." },
      { property: "og:title", content: "Семья и дом · Топи Розитты" },
      { property: "og:description", content: "Пригласите родных по ссылке или QR-коду." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AppShell>{(d, t) => <Family d={d} token={t} />}</AppShell>,
});

function Family({ d, token }: { d: HouseholdData; token: string }) {
  const [qr, setQr] = useState("");
  const qc = useQueryClient();
  const addr = useQuery({ queryKey: ["address", token], queryFn: () => getAddress({ data: { token } }) });
  const [address, setAddr] = useState<string | null>(null);
  const shown = address ?? addr.data ?? "";
  const saveAddress = async () => {
    try {
      await setAddress({ data: { token, address: shown } });
      await qc.invalidateQueries({ queryKey: ["address", token] });
      setAddr(null);
      toast.success("Адрес сохранён");
    } catch (e) { toast.error((e as Error).message); }
  };
  const link = typeof window !== "undefined" ? `${location.origin}/join/${token}` : "";
  useEffect(() => {
    QRCode.toDataURL(link, { width: 480, margin: 1 }).then(setQr);
  }, [link]);
  return (
    <div className="space-y-5 pt-2">
      <h1 className="font-display text-2xl font-bold">Семья и дом</h1>
      <section className="space-y-2 rounded-3xl bg-card p-4">
        <p className="font-semibold">Этот дом</p>
        <p className="text-sm text-muted-foreground">Нажмите, чтобы переименовать, переключиться на другой дом или добавить новый.</p>
        <HouseSwitcher token={token} name={d.household.name} />
        <label className="block pt-2 text-sm font-medium" htmlFor="house-address">Адрес</label>
        <Input id="house-address" value={shown} onChange={(e) => setAddr(e.target.value)} placeholder="Город, улица, дом, квартира" className="h-12" />
        {address !== null && address !== (addr.data ?? "") && <Button className="h-11 w-full" onClick={saveAddress}>Сохранить адрес</Button>}
      </section>
      <h2 className="font-semibold">Подключить телефон</h2>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>На втором телефоне откройте камеру.</li>
        <li>Наведите её на этот код и откройте ссылку.</li>
        <li>Готово — там тот же дом, сундуки общие.</li>
      </ol>
      <div className="space-y-3 rounded-3xl bg-card p-5 text-center">
        <p className="font-semibold">Наведите камеру телефона на код</p>
        {qr && <img src={qr} alt="QR-код приглашения" className="mx-auto w-64 rounded-xl bg-white p-2 sm:w-72" />}
        <p className="text-sm text-muted-foreground">Каждый, у кого есть этот код или ссылка, видит и меняет все сундуки. Не публикуйте его.</p>
        <Button
          variant="outline"
          className="h-12 w-full"
          onClick={async () => {
            if (navigator.share) await navigator.share({ title: "Наши сундуки", url: link }).catch(() => {});
            else {
              await navigator.clipboard.writeText(link);
              toast.success("Ссылка скопирована");
            }
          }}
        >
          Отправить ссылку
        </Button>
        <Button variant="ghost" className="w-full" onClick={async () => { await navigator.clipboard.writeText(link); toast.success("Ссылка скопирована"); }}>Скопировать ссылку</Button>
      </div>
      <button className="w-full py-2 text-sm text-muted-foreground underline" onClick={() => toast("Выйти на этом устройстве? Вернуться можно по ссылке-ключу.", { action: { label: "Выйти", onClick: () => setToken(null) }, cancel: { label: "Остаться", onClick: () => {} } })}>
        Выйти на этом устройстве
      </button>
    </div>
  );
}
