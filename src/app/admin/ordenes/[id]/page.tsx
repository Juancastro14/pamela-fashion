import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Mail, MapPin, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getOrderById } from "@/lib/queries/orders";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
  SALE_CHANNEL_LABELS,
} from "@/lib/constants";
import {
  formatCurrency,
  formatDateTime,
  formatInvoiceNumber,
  formatOrderNumber,
} from "@/lib/format";
import { StatusActions } from "./status-actions";

export const metadata = { title: "Detalle de orden" };

export default async function OrdenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  return (
    <div className="p-8">
      <Link
        href="/admin/ordenes"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a órdenes
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-mono font-serif text-3xl font-semibold tracking-tight">
            {formatOrderNumber(order.orderNumber)}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <Badge variant="outline" className={ORDER_STATUS_COLORS[order.status]}>
              {ORDER_STATUS_LABELS[order.status]}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {SALE_CHANNEL_LABELS[order.channel]} · {formatDateTime(order.createdAt)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {order.invoice && (
            <Button variant="outline" asChild>
              <a
                href={`/api/facturas/${order.invoice.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FileText className="h-4 w-4" />
                {formatInvoiceNumber(order.invoice.invoiceNumber)}
              </a>
            </Button>
          )}
          <StatusActions orderId={order.id} currentStatus={order.status} />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Productos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                      {item.product.images[0] ? (
                        <Image
                          src={item.product.images[0].url}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.variantLabel}
                      </p>
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-muted-foreground">
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </p>
                      <p className="font-medium">
                        {formatCurrency(Number(item.unitPrice) * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-base font-medium pt-2 border-t">
                  <span>Total</span>
                  <span>{formatCurrency(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {order.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas del pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm text-muted-foreground">
                  {order.notes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cliente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <Link
                  href={`/admin/clientes/${order.customer.id}`}
                  className="font-medium hover:text-primary"
                >
                  {order.customer.name}
                </Link>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" />
                <a
                  href={`tel:${order.customer.phone}`}
                  className="hover:text-foreground"
                >
                  {order.customer.phone}
                </a>
              </div>
              {order.customer.email && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <a
                    href={`mailto:${order.customer.email}`}
                    className="hover:text-foreground"
                  >
                    {order.customer.email}
                  </a>
                </div>
              )}
              <Separator />
              <div className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="whitespace-pre-line">{order.customer.address}</p>
                  {order.customer.city && (
                    <p className="text-xs">{order.customer.city}</p>
                  )}
                </div>
              </div>
              {order.customer.phone && (
                <a
                  href={`https://wa.me/${order.customer.phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-md bg-emerald-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-emerald-700"
                >
                  Abrir WhatsApp
                </a>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Línea de tiempo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Creada</span>
                <span>{formatDateTime(order.createdAt)}</span>
              </div>
              {order.confirmedAt && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Confirmada</span>
                  <span>{formatDateTime(order.confirmedAt)}</span>
                </div>
              )}
              {order.deliveredAt && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entregada</span>
                  <span>{formatDateTime(order.deliveredAt)}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
