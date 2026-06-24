"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { updateOrderStatus } from "@/lib/actions/orders";
import { ORDER_STATUS_LABELS } from "@/lib/constants";

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"];

export function StatusActions({
  orderId,
  currentStatus,
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleChange(newStatus: OrderStatus) {
    if (newStatus === currentStatus) return;

    if (newStatus === "CANCELLED") {
      if (!confirm("¿Cancelar esta orden? Se devolverá el stock.")) return;
    }

    startTransition(async () => {
      const res = await updateOrderStatus(orderId, newStatus);
      if (res.ok) {
        toast.success(`Estado cambiado a "${ORDER_STATUS_LABELS[newStatus]}"`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={pending}>
          Cambiar estado
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {STATUSES.map((s) => (
          <DropdownMenuItem
            key={s}
            disabled={s === currentStatus}
            onSelect={() => handleChange(s)}
          >
            {ORDER_STATUS_LABELS[s]}
            {s === currentStatus && (
              <span className="ml-auto text-xs text-muted-foreground">actual</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
