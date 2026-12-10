import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { onSale } from "@/lib/sale";
import gold from "@/assets/rozitta-gold.webp";

export function SaleCelebration() {
  const [what, setWhat] = useState("");
  useEffect(() => onSale(setWhat), []);
  return <Dialog open={!!what} onOpenChange={(open) => { if (!open) setWhat(""); }}><DialogContent style={{ background: "var(--background)" }} className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl border-2 border-warning text-center">
    <DialogTitle className="font-display text-lg text-warning">Продано! Золото в болоте!</DialogTitle>
    <DialogDescription>{what}. Стало свободнее — Розитта радуется вместе с вами.</DialogDescription>
    <img src={gold} width={512} height={512} alt="Розитта купается в ванне с золотыми монетами" className="sale-gold pixel mx-auto w-72 max-w-full rounded-3xl" />
    <Button onClick={() => setWhat("")}>Ура, дальше!</Button>
  </DialogContent></Dialog>;
}
