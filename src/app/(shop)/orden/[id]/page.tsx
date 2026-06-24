import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency, formatOrderNumber, formatDateTime } from "@/lib/format";

export const metadata = { title: "Pedido confirmado" };

export default async function OrdenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      customer: true,
      items: {
        include: {
          product: { include: { images: { take: 1, orderBy: { order: "asc" } } } },
        },
      },
    },
  });

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-lg border bg-card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="h-7 w-7 text-primary" />
        </div>
        <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">
          ¡Pedido recibido!
        </h1>
        <p className="mt-2 text-muted-foreground">
          Tu número de orden es{" "}
          <span className="font-mono font-medium text-foreground">
            {formatOrderNumber(order.orderNumber)}
          </span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatDateTime(order.createdAt)}
        </p>
      </div>

      <Card className="mt-6">
        <CardContent className="space-y-6 p-6">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Resumen
            </h2>
            <div className="mt-3 space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex gap-3">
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
                  <div className="flex-1 text-sm">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.variantLabel} · {item.quantity}u
                    </p>
                  </div>
                  <p className="text-sm font-medium">
                    {formatCurrency(Number(item.unitPrice) * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="flex justify-between text-base">
            <span className="font-medium">Total</span>
            <span className="font-medium">{formatCurrency(order.total)}</span>
          </div>

          <Separator />

          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <h3 className="font-semibold uppercase tracking-wide text-xs text-muted-foreground">
                Contacto
              </h3>
              <p className="mt-1.5 font-medium">{order.customer.name}</p>
              <p className="text-muted-foreground">{order.customer.phone}</p>
              {order.customer.email && (
                <p className="text-muted-foreground">{order.customer.email}</p>
              )}
            </div>
            <div>
              <h3 className="font-semibold uppercase tracking-wide text-xs text-muted-foreground">
                Entrega
              </h3>
              <p className="mt-1.5 whitespace-pre-line">{order.customer.address}</p>
              {order.customer.city && (
                <p className="text-muted-foreground">{order.customer.city}</p>
              )}
            </div>
          </div>

          {order.notes && (
            <>
              <Separator />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Notas
                </h3>
                <p className="mt-1.5 text-sm whitespace-pre-line">{order.notes}</p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 rounded-md bg-muted/30 p-4 text-sm text-muted-foreground">
        <p>
          📞 Te contactaremos a la brevedad por WhatsApp o teléfono para
          coordinar pago y entrega. Guarda tu número de orden{" "}
          <span className="font-mono font-medium text-foreground">
            {formatOrderNumber(order.orderNumber)}
          </span>
          .
        </p>
      </div>

      <div className="mt-6 flex justify-center">
        <Button asChild variant="outline">
          <Link href="/catalogo">Seguir comprando</Link>
        </Button>
      </div>
    </div>
  );
}
