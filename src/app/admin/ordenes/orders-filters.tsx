"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ORDER_STATUS_LABELS, SALE_CHANNEL_LABELS } from "@/lib/constants";
import type { OrderStatus, SaleChannel } from "@prisma/client";

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"];
const CHANNELS: SaleChannel[] = ["WEB", "INSTAGRAM", "FACEBOOK", "TIKTOK", "WHATSAPP", "OTHER"];

type Current = {
  estado: OrderStatus | null;
  canal: SaleChannel | null;
  q: string;
};

export function OrdersFilters({ current }: { current: Current }) {
  const router = useRouter();
  const params = useSearchParams();

  function update(patch: Partial<Current>) {
    const next = new URLSearchParams(params);
    const merged = { ...current, ...patch };
    if (merged.estado) next.set("estado", merged.estado);
    else next.delete("estado");
    if (merged.canal) next.set("canal", merged.canal);
    else next.delete("canal");
    if (merged.q) next.set("q", merged.q);
    else next.delete("q");
    router.push(`/admin/ordenes?${next.toString()}`);
  }

  const hasFilters = current.estado || current.canal || current.q;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative max-w-xs flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          defaultValue={current.q}
          onChange={(e) => update({ q: e.target.value })}
          placeholder="Buscar por cliente o teléfono…"
          className="pl-10"
        />
      </div>

      <Select
        value={current.estado ?? "all"}
        onValueChange={(v) => update({ estado: v === "all" ? null : (v as OrderStatus) })}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos los estados</SelectItem>
          {STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {ORDER_STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={current.canal ?? "all"}
        onValueChange={(v) => update({ canal: v === "all" ? null : (v as SaleChannel) })}
      >
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Canal" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos los canales</SelectItem>
          {CHANNELS.map((c) => (
            <SelectItem key={c} value={c}>
              {SALE_CHANNEL_LABELS[c]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/admin/ordenes")}
        >
          <X className="h-4 w-4" />
          Limpiar
        </Button>
      )}
    </div>
  );
}
