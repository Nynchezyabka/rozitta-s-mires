import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { BoxDelete } from "@/components/BoxDelete";
import { useOffline } from "@/lib/use-offline";

export function BoxCard({ token, id, number, children, className }: { token: string; id: string; number: number; children: ReactNode; className: string }) {
  const [menu, setMenu] = useState(false);
  const [remove, setRemove] = useState(false);
  const { offline } = useOffline(token);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  useEffect(() => clear, []);
  const down = (e: PointerEvent) => {
    clear(); held.current = false;
    if (e.pointerType === "mouse" || !e.isPrimary) return;
    origin.current = { x: e.clientX, y: e.clientY };
    timer.current = setTimeout(() => { held.current = true; setMenu(true); }, 550);
  };
  return <div className="relative min-w-0" data-testid={`box-card-${number}`}>
    <Link to="/box/$id" params={{ id }} className={className + " select-none"} onPointerDown={down}
      onPointerMove={(e) => { if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 10) clear(); }}
      onPointerUp={clear} onPointerCancel={clear} onPointerLeave={clear}
      onClick={(e) => { if (held.current) { e.preventDefault(); held.current = false; } }}
      onContextMenu={(e) => { e.preventDefault(); clear(); setMenu(true); }}>
      {children}
    </Link>
    <DropdownMenu open={menu} onOpenChange={setMenu}><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label={`Действия с сундуком №${number}`} className="absolute right-2 top-2 h-11 w-11 border-2 bg-card text-foreground"><MoreHorizontal /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end"><DropdownMenuItem disabled={offline} className="min-h-11" onSelect={() => setRemove(true)}><Trash2 />Отправить в корзину</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
    <BoxDelete token={token} id={id} number={number} open={remove} onOpenChange={setRemove} />
  </div>;
}
