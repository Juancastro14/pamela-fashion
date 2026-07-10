import Link from "next/link";
import type { OrderStatus, SaleChannel } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getOrders, getOrderStatusCounts } from "@/lib/queries/orders";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
  SALE_CHANNEL_LABELS,
} from "@/lib/constants";
import { formatCurrency, formatDateTime, formatOrderNumber } from "@/lib/format";
import { OrdersFilters } from "./orders-filters";
import { BulkDownloadInvoicesButton } from "./bulk-download-button";
import { db } from "@/lib/db";

export const metadata = { title: "Órdenes" };

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "DELIVERED", "CANCELLED"];

export default async function OrdenesPage({
  searchParams,
}: {
  searchParams: Promise<{
    estado?: OrderStatus;
    canal?: SaleChannel;
    q?: string;
  }>;
}) {
  const sp = await searchParams;
  const [orders, counts, invoiceCount] = await Promise.all([
    getOrders({ status: sp.estado, channel: sp.canal, search: sp.q }),
    getOrderStatusCounts(),
    db.invoice.count(),
  ]);

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">Órdenes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gestiona los pedidos de tu tienda.
          </p>
        </div>
        <BulkDownloadInvoicesButton count={invoiceCount} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATUSES.map((s) => (
          <Card key={s}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {ORDER_STATUS_LABELS[s]}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{counts[s]}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <OrdersFilters
          current={{
            estado: sp.estado ?? null,
            canal: sp.canal ?? null,
            q: sp.q ?? "",
          }}
        />
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Orden</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Canal</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Fecha</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  Sin órdenes que coincidan con esos filtros.
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <Link
                      href={`/admin/ordenes/${order.id}`}
                      className="font-mono font-medium text-primary hover:underline"
                    >
                      {formatOrderNumber(order.orderNumber)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{order.customer.name}</p>
                    <p className="text-xs text-muted-foreground">{order.customer.phone}</p>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {SALE_CHANNEL_LABELS[order.channel]}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={ORDER_STATUS_COLORS[order.status]}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(order.total)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(order.createdAt)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
