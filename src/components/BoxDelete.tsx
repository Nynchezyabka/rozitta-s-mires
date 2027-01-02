import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteBox, restoreBox } from "@/lib/store";
import { useOffline } from "@/lib/use-offline";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export function BoxDelete({ token, id, number, open, onOpenChange, onDeleted }: { token: string; id: string; number: number; open: boolean; onOpenChange: (v: boolean) => void; onDeleted?: () => void }) {
  const qc = useQueryClient();
  const { offline } = useOffline(token);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["household", token] }), qc.invalidateQueries({ queryKey: ["trash", token] })]);
  const undo = useMutation({ mutationFn: () => restoreBox({ data: { token, id } }), onSuccess: async () => { await refresh(); toast.success("Сундук возвращён"); }, onError: (e) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: () => deleteBox({ data: { token, id } }), onSuccess: async () => {
    await refresh(); onOpenChange(false); onDeleted?.();
    toast(`Сундук №${number} в корзине`, { duration: 7000, action: { label: "Вернуть", onClick: () => undo.mutate() } });
  }, onError: (e) => toast.error(e.message) });
  return <AlertDialog open={open} onOpenChange={(v) => { if (!remove.isPending) onOpenChange(v); }}><AlertDialogContent>
    <AlertDialogHeader><AlertDialogTitle>Отправить сундук №{number} в корзину?</AlertDialogTitle><AlertDialogDescription>Сундук и его содержимое можно будет восстановить из корзины. Несохранённые правки не сохранятся.</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Отмена</AlertDialogCancel><Button variant="destructive" disabled={offline || remove.isPending} onClick={() => remove.mutate()}>{remove.isPending ? "Переношу…" : "В корзину"}</Button></AlertDialogFooter>
  </AlertDialogContent></AlertDialog>;
}
export function BoxDeleteButton({ token, id, number, onDeleted }: { token: string; id: string; number: number; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const { offline } = useOffline(token);
  return <><Button variant="outline" className="min-h-11 border-destructive bg-card text-foreground" disabled={offline} onClick={() => setOpen(true)}><Trash2 />Отправить в корзину</Button><BoxDelete token={token} id={id} number={number} open={open} onOpenChange={setOpen} onDeleted={onDeleted} /></>;
}
