"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import type { Category } from "@prisma/client";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function MobileNav({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="rounded-md p-2 hover:bg-accent md:hidden"
        aria-label="Menú"
      >
        <Menu className="h-5 w-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <SheetHeader className="mb-6">
          <SheetTitle className="font-serif text-xl">Pamela Fashion</SheetTitle>
        </SheetHeader>
        <nav className="space-y-1">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Inicio
          </Link>
          <Link
            href="/catalogo"
            onClick={() => setOpen(false)}
            className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Todo el catálogo
          </Link>
          {categories.length > 0 && (
            <div className="pt-3">
              <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Categorías
              </p>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/catalogo?categoria=${c.slug}`}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm hover:bg-accent"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
          <div className="pt-3">
            <Link
              href="/carrito"
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
            >
              Carrito
            </Link>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
