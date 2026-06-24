"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Category } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type Current = {
  categoria: string | null;
  talla: string | null;
  color: string | null;
  min: string | null;
  max: string | null;
};

type Props = {
  categories: Category[];
  sizes: string[];
  colors: { name: string; hex: string | null }[];
  current: Current;
  mobile?: boolean;
};

export function CatalogFilters({ categories, sizes, colors, current, mobile }: Props) {
  if (mobile) {
    return (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm">
            <SlidersHorizontal className="h-4 w-4" />
            Filtros
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80 overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle>Filtros</SheetTitle>
          </SheetHeader>
          <FiltersBody categories={categories} sizes={sizes} colors={colors} current={current} />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div className="sticky top-20">
      <FiltersBody categories={categories} sizes={sizes} colors={colors} current={current} />
    </div>
  );
}

function FiltersBody({ categories, sizes, colors, current }: Omit<Props, "mobile">) {
  const router = useRouter();
  const [minPrice, setMinPrice] = useState(current.min ?? "");
  const [maxPrice, setMaxPrice] = useState(current.max ?? "");

  function buildHref(patch: Partial<Current>) {
    const next: Record<string, string> = {};
    const merged = { ...current, ...patch };
    if (merged.categoria) next.categoria = merged.categoria;
    if (merged.talla) next.talla = merged.talla;
    if (merged.color) next.color = merged.color;
    if (merged.min) next.min = merged.min;
    if (merged.max) next.max = merged.max;
    const qs = new URLSearchParams(next).toString();
    return `/catalogo${qs ? `?${qs}` : ""}`;
  }

  function nav(patch: Partial<Current>) {
    router.push(buildHref(patch));
  }

  function applyPrice() {
    nav({ min: minPrice || null, max: maxPrice || null });
  }

  const hasAnyFilter =
    current.categoria || current.talla || current.color || current.min || current.max;

  return (
    <div className="space-y-6">
      {hasAnyFilter && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setMinPrice("");
            setMaxPrice("");
            router.push("/catalogo");
          }}
          className="w-full justify-start text-muted-foreground"
        >
          <X className="h-4 w-4" />
          Limpiar filtros
        </Button>
      )}

      <div>
        <h3 className="mb-3 text-sm font-semibold">Categoría</h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => nav({ categoria: null })}
            className={`block w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
              !current.categoria
                ? "bg-accent font-medium"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Todas
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => nav({ categoria: c.slug })}
              className={`block w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                current.categoria === c.slug
                  ? "bg-accent font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {sizes.length > 0 && (
        <>
          <div>
            <h3 className="mb-3 text-sm font-semibold">Talla</h3>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => nav({ talla: current.talla === s ? null : s })}
                  className={`h-9 min-w-[40px] rounded-md border px-2 text-sm transition-colors ${
                    current.talla === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:border-primary"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <Separator />
        </>
      )}

      {colors.length > 0 && (
        <>
          <div>
            <h3 className="mb-3 text-sm font-semibold">Color</h3>
            <div className="space-y-1">
              {colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() =>
                    nav({ color: current.color === c.name ? null : c.name })
                  }
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                    current.color === c.name
                      ? "bg-accent font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border"
                    style={{ background: c.hex ?? "#ccc" }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <Separator />
        </>
      )}

      <div>
        <h3 className="mb-3 text-sm font-semibold">Precio (RD$)</h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor="min" className="text-xs text-muted-foreground">
              Mínimo
            </Label>
            <Input
              id="min"
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="h-9"
            />
          </div>
          <div>
            <Label htmlFor="max" className="text-xs text-muted-foreground">
              Máximo
            </Label>
            <Input
              id="max"
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-9"
            />
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={applyPrice} className="mt-2 w-full">
          Aplicar
        </Button>
      </div>
    </div>
  );
}
