"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Plus, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/format";
import { SALE_CHANNEL_LABELS } from "@/lib/constants";
import { createManualSale } from "@/lib/actions/orders";

type Variant = {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  stock: number;
};

type Product = {
  id: string;
  name: string;
  price: number;
  categoryName: string;
  imageUrl: string | null;
  variants: Variant[];
};

type CartLine = {
  productId: string;
  productName: string;
  variantId: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  stockAvailable: number;
  imageUrl: string | null;
};

const CHANNELS = ["INSTAGRAM", "FACEBOOK", "TIKTOK", "WHATSAPP", "OTHER"] as const;

export function ManualSaleForm({ products }: { products: Product[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [shippingMethod, setShippingMethod] = useState("");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("INSTAGRAM");

  const [lines, setLines] = useState<CartLine[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

  function addLine(line: CartLine) {
    setLines((current) => {
      const existing = current.find((l) => l.variantId === line.variantId);
      if (existing) {
        return current.map((l) =>
          l.variantId === line.variantId
            ? {
                ...l,
                quantity: Math.min(l.quantity + line.quantity, l.stockAvailable),
              }
            : l
        );
      }
      return [...current, line];
    });
    setPickerOpen(false);
  }

  function updateQuantity(variantId: string, qty: number) {
    setLines((current) => {
      if (qty <= 0) return current.filter((l) => l.variantId !== variantId);
      return current.map((l) =>
        l.variantId === variantId
          ? { ...l, quantity: Math.min(qty, l.stockAvailable) }
          : l
      );
    });
  }

  function removeLine(variantId: string) {
    setLines((current) => current.filter((l) => l.variantId !== variantId));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (lines.length === 0) {
      toast.error("Agrega al menos un producto");
      return;
    }
    startTransition(async () => {
      const result = await createManualSale({
        customer: {
          name,
          phone,
          email: email || undefined,
          address,
          city: city || undefined,
          notes: customerNotes || undefined,
        },
        items: lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
        })),
        channel,
        shippingMethod: shippingMethod || undefined,
        notes: orderNotes || undefined,
      });

      if (result.ok) {
        toast.success("Venta registrada y factura generada");
        router.push(`/admin/ordenes/${result.orderId}`);
      } else {
        if (result.outOfStock?.length) {
          toast.error("Stock insuficiente", {
            description: result.outOfStock.join(" · "),
          });
        } else {
          toast.error(result.error);
        }
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Cliente</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="name">Nombre completo *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono / WhatsApp *</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                placeholder="809-000-0000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email (opcional)</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Dirección *</Label>
              <Textarea
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
                rows={2}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="city">Ciudad / Provincia</Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Productos</CardTitle>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPickerOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Agregar producto
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {lines.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Aún no agregaste productos a esta venta.
              </p>
            ) : (
              <div className="divide-y">
                {lines.map((line) => (
                  <div
                    key={line.variantId}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                      {line.imageUrl ? (
                        <Image
                          src={line.imageUrl}
                          alt={line.productName}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{line.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {line.size} · {line.color} · {formatCurrency(line.unitPrice)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.variantId, line.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-md border hover:bg-accent"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-medium">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(line.variantId, line.quantity + 1)}
                        disabled={line.quantity >= line.stockAvailable}
                        className="flex h-8 w-8 items-center justify-center rounded-md border hover:bg-accent disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>
                    <p className="w-20 text-right font-medium text-sm">
                      {formatCurrency(line.unitPrice * line.quantity)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeLine(line.variantId)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Entrega y notas (opcional)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shippingMethod">Método de entrega</Label>
              <Input
                id="shippingMethod"
                value={shippingMethod}
                onChange={(e) => setShippingMethod(e.target.value)}
                placeholder="Ej. Caribe Tours, Vimenpaq, Entrega personal…"
              />
              <p className="text-xs text-muted-foreground">
                Aparecerá en la factura como método de entrega.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="orderNotes">Notas del pedido</Label>
              <Textarea
                id="orderNotes"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                rows={3}
                placeholder="Forma de pago, observaciones, etc."
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="sticky top-20">
          <CardHeader>
            <CardTitle className="text-base">Resumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="channel">Canal</Label>
              <Select
                value={channel}
                onValueChange={(v) => setChannel(v as (typeof CHANNELS)[number])}
              >
                <SelectTrigger id="channel">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {SALE_CHANNEL_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {lines.reduce((s, l) => s + l.quantity, 0)} producto(s)
                </span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
            </div>

            <Separator />

            <div className="flex justify-between text-base font-medium">
              <span>Total</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={pending || lines.length === 0}
            >
              {pending ? "Registrando…" : "Registrar venta"}
            </Button>

            <p className="text-xs text-muted-foreground">
              La orden se crea en estado <strong>Confirmada</strong> y se descuenta
              el stock inmediatamente.
            </p>
          </CardContent>
        </Card>
      </div>

      <ProductPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        products={products}
        onSelect={addLine}
      />
    </form>
  );
}

type PickerProps = {
  open: boolean;
  onClose: () => void;
  products: Product[];
  onSelect: (line: CartLine) => void;
};

function ProductPickerDialog({ open, onClose, products, onSelect }: PickerProps) {
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [quantity, setQuantity] = useState(1);

  const filtered = useMemo(
    () =>
      search
        ? products.filter((p) =>
            p.name.toLowerCase().includes(search.toLowerCase())
          )
        : products,
    [products, search]
  );

  function reset() {
    setSearch("");
    setSelectedProduct(null);
    setSelectedVariant(null);
    setQuantity(1);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleAdd() {
    if (!selectedProduct || !selectedVariant) return;
    onSelect({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      color: selectedVariant.color,
      unitPrice: selectedProduct.price,
      quantity,
      stockAvailable: selectedVariant.stock,
      imageUrl: selectedProduct.imageUrl,
    });
    reset();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) handleClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {selectedProduct ? selectedProduct.name : "Selecciona producto"}
          </DialogTitle>
        </DialogHeader>

        {!selectedProduct ? (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto…"
                className="pl-10"
                autoFocus
              />
            </div>
            <div className="max-h-96 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Sin productos disponibles.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {filtered.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProduct(p)}
                      className="flex gap-3 rounded-md border p-2 text-left hover:border-primary hover:bg-accent/50"
                    >
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt={p.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="flex-1 text-sm">
                        <p className="font-medium line-clamp-1">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.categoryName} · {formatCurrency(p.price)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              ← Cambiar producto
            </button>

            <div>
              <p className="mb-2 text-sm font-medium">Variante</p>
              <div className="grid gap-1 max-h-64 overflow-y-auto">
                {selectedProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:border-primary ${
                      selectedVariant?.id === v.id ? "border-primary bg-accent/50" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-4 w-4 rounded-full border"
                        style={{ background: v.colorHex ?? "#ccc" }}
                      />
                      <span className="font-medium">{v.size}</span>
                      <span className="text-muted-foreground">{v.color}</span>
                    </span>
                    <Badge variant="secondary">{v.stock} en stock</Badge>
                  </button>
                ))}
              </div>
            </div>

            {selectedVariant && (
              <div>
                <p className="mb-2 text-sm font-medium">Cantidad</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-9 w-9 rounded-md border hover:bg-accent"
                  >
                    −
                  </button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(selectedVariant.stock, q + 1))
                    }
                    disabled={quantity >= selectedVariant.stock}
                    className="h-9 w-9 rounded-md border hover:bg-accent disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          {selectedProduct && (
            <Button
              type="button"
              onClick={handleAdd}
              disabled={!selectedVariant}
            >
              Agregar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
