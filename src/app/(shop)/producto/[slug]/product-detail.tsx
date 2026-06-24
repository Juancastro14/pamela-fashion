"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart/cart-context";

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
  slug: string;
  price: number;
  imageUrl: string | null;
  variants: Variant[];
};

export function ProductDetail({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const sizes = useMemo(() => {
    const set = new Set<string>();
    for (const v of product.variants) set.add(v.size);
    return Array.from(set);
  }, [product.variants]);

  const colors = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const v of product.variants) {
      if (!map.has(v.color)) map.set(v.color, v.colorHex);
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product.variants]);

  const selectedVariant = useMemo(() => {
    if (!selectedSize || !selectedColor) return null;
    return (
      product.variants.find(
        (v) => v.size === selectedSize && v.color === selectedColor
      ) ?? null
    );
  }, [selectedSize, selectedColor, product.variants]);

  const stockAvailable = selectedVariant?.stock ?? 0;
  const isAvailable = !!selectedVariant && stockAvailable > 0;

  function getSizeStock(size: string) {
    if (!selectedColor) {
      return product.variants
        .filter((v) => v.size === size)
        .reduce((s, v) => s + v.stock, 0);
    }
    const v = product.variants.find(
      (v) => v.size === size && v.color === selectedColor
    );
    return v?.stock ?? 0;
  }

  function getColorStock(color: string) {
    if (!selectedSize) {
      return product.variants
        .filter((v) => v.color === color)
        .reduce((s, v) => s + v.stock, 0);
    }
    const v = product.variants.find(
      (v) => v.color === color && v.size === selectedSize
    );
    return v?.stock ?? 0;
  }

  function handleAddToCart() {
    if (!selectedVariant) {
      toast.error("Selecciona talla y color");
      return;
    }
    if (stockAvailable === 0) {
      toast.error("Esta variante está agotada");
      return;
    }
    addItem({
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      variantId: selectedVariant.id,
      size: selectedVariant.size,
      color: selectedVariant.color,
      unitPrice: product.price,
      quantity,
      imageUrl: product.imageUrl,
      stockAvailable: selectedVariant.stock,
    });
    toast.success("Agregado al carrito", {
      action: {
        label: "Ver carrito",
        onClick: () => router.push("/carrito"),
      },
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-medium">
          Talla{selectedSize && <span className="text-muted-foreground">: {selectedSize}</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => {
            const stock = getSizeStock(size);
            const disabled = stock === 0;
            return (
              <button
                key={size}
                type="button"
                disabled={disabled}
                onClick={() => setSelectedSize(size)}
                className={`h-10 min-w-[44px] rounded-md border px-3 text-sm transition-colors ${
                  selectedSize === size
                    ? "border-primary bg-primary text-primary-foreground"
                    : disabled
                      ? "cursor-not-allowed text-muted-foreground line-through opacity-50"
                      : "hover:border-primary"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">
          Color{selectedColor && <span className="text-muted-foreground">: {selectedColor}</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => {
            const stock = getColorStock(c.name);
            const disabled = stock === 0;
            return (
              <button
                key={c.name}
                type="button"
                disabled={disabled}
                onClick={() => setSelectedColor(c.name)}
                title={c.name}
                className={`relative flex h-10 items-center gap-2 rounded-md border px-3 text-sm transition-colors ${
                  selectedColor === c.name
                    ? "border-primary"
                    : disabled
                      ? "cursor-not-allowed opacity-50"
                      : "hover:border-primary"
                }`}
              >
                <span
                  className="h-5 w-5 rounded-full border"
                  style={{ background: c.hex ?? "#ccc" }}
                />
                <span className={disabled ? "line-through" : ""}>{c.name}</span>
                {selectedColor === c.name && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Cantidad</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="h-10 w-10 rounded-md border text-lg hover:bg-accent disabled:opacity-50"
          >
            −
          </button>
          <span className="w-12 text-center font-medium">{quantity}</span>
          <button
            type="button"
            onClick={() =>
              setQuantity((q) =>
                isAvailable ? Math.min(stockAvailable, q + 1) : q + 1
              )
            }
            disabled={isAvailable && quantity >= stockAvailable}
            className="h-10 w-10 rounded-md border text-lg hover:bg-accent disabled:opacity-50"
          >
            +
          </button>
          {selectedVariant && (
            <p className="ml-3 text-xs text-muted-foreground">
              {stockAvailable === 0
                ? "Agotado"
                : `${stockAvailable} disponibles`}
            </p>
          )}
        </div>
      </div>

      <Button
        size="lg"
        className="w-full"
        onClick={handleAddToCart}
        disabled={!isAvailable}
      >
        <ShoppingBag className="h-4 w-4" />
        {!selectedVariant
          ? "Selecciona talla y color"
          : stockAvailable === 0
            ? "Agotado"
            : "Agregar al carrito"}
      </Button>

      <p className="text-xs text-muted-foreground">
        ⓘ No procesamos pagos online. Después de hacer tu pedido, te contactamos
        para coordinar pago y entrega.
      </p>
    </div>
  );
}
