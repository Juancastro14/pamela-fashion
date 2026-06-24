"use client";

import Link from "next/link";
import Image from "next/image";
import { Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/cart-context";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function CartView() {
  const { items, ready, subtotal, updateQuantity, removeItem } = useCart();

  if (!ready) {
    return (
      <div className="rounded-lg border border-dashed bg-muted/30 p-12 text-center text-sm text-muted-foreground">
        Cargando…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
          <ShoppingBag className="h-10 w-10 text-muted-foreground" />
          <div>
            <p className="font-medium">Tu carrito está vacío</p>
            <p className="text-sm text-muted-foreground">
              Explora el catálogo y agrega productos que te encanten.
            </p>
          </div>
          <Button asChild>
            <Link href="/catalogo">Ver catálogo</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.variantId}>
            <CardContent className="flex gap-4 p-4">
              <Link
                href={`/producto/${item.productSlug}`}
                className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-muted"
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                ) : null}
              </Link>

              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/producto/${item.productSlug}`}
                      className="font-medium hover:text-primary"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {item.size} · {item.color}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Quitar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-auto flex items-center justify-between gap-4 pt-2">
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.variantId, item.quantity - 1)
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-md border hover:bg-accent"
                    >
                      −
                    </button>
                    <span className="w-10 text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.variantId, item.quantity + 1)
                      }
                      disabled={item.quantity >= item.stockAvailable}
                      className="flex h-8 w-8 items-center justify-center rounded-md border hover:bg-accent disabled:opacity-50"
                    >
                      +
                    </button>
                    {item.quantity >= item.stockAvailable && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        Máximo disponible
                      </span>
                    )}
                  </div>
                  <p className="font-medium">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <Card className="sticky top-20">
          <CardContent className="space-y-4 p-6">
            <h2 className="font-serif text-xl font-semibold">Resumen</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Envío</span>
                <span>Por coordinar</span>
              </div>
            </div>
            <Separator />
            <div className="flex justify-between text-base">
              <span className="font-medium">Total</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            <Button asChild className="w-full" size="lg">
              <Link href="/checkout">Continuar al checkout</Link>
            </Button>
            <p className="text-xs text-muted-foreground">
              No procesamos pagos online. Te contactaremos por WhatsApp o
              teléfono para coordinar.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
