import Link from "next/link";
import { CartProvider } from "@/lib/cart/cart-context";
import { CartButton } from "@/components/shop/cart-button";
import { MobileNav } from "@/components/shop/mobile-nav";
import { BrandLogo } from "@/components/brand-logo";
import { getCategories } from "@/lib/queries/categories";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const categories = await getCategories({ onlyActive: true });

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4">
            <div className="flex items-center gap-2">
              <MobileNav categories={categories} />
              <Link href="/" className="flex items-center">
                <BrandLogo size="md" />
              </Link>
            </div>
            <nav className="hidden gap-6 text-sm md:flex">
              <Link href="/catalogo" className="hover:text-primary">
                Catálogo
              </Link>
              {categories.slice(0, 4).map((c) => (
                <Link
                  key={c.id}
                  href={`/catalogo?categoria=${c.slug}`}
                  className="hover:text-primary"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
            <CartButton />
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-muted-foreground">
            <p>© {new Date().getFullYear()} Pamela Fashion · República Dominicana</p>
          </div>
        </footer>
      </div>
    </CartProvider>
  );
}
