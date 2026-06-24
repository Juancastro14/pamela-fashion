"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart/cart-context";

export function CartButton() {
  const { itemCount, ready } = useCart();

  return (
    <Link
      href="/carrito"
      className="relative rounded-md p-2 hover:bg-accent"
      aria-label="Carrito"
    >
      <ShoppingBag className="h-5 w-5" />
      {ready && itemCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1 text-xs font-medium text-primary-foreground">
          {itemCount}
        </span>
      )}
    </Link>
  );
}
