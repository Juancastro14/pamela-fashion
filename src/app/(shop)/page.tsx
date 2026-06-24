import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getFeaturedProducts } from "@/lib/queries/products";
import { getCategories } from "@/lib/queries/categories";
import { ProductCard } from "@/components/shop/product-card";

export default async function HomePage() {
  const [featured, categories] = await Promise.all([
    getFeaturedProducts(8),
    getCategories({ onlyActive: true }),
  ]);

  return (
    <div>
      <section className="relative overflow-hidden border-b">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 md:grid-cols-2 md:py-28">
          <div className="flex flex-col justify-center gap-6">
            <p className="text-sm uppercase tracking-widest text-muted-foreground">
              Nueva temporada
            </p>
            <h1 className="font-serif text-5xl font-semibold leading-tight tracking-tight md:text-6xl">
              Moda que te acompaña
            </h1>
            <p className="max-w-md text-lg text-muted-foreground">
              Piezas únicas para la mujer dominicana. Ordena online y te
              contactamos para coordinar la entrega.
            </p>
            <div className="flex gap-3">
              <Button asChild size="lg">
                <Link href="/catalogo">Ver catálogo</Link>
              </Button>
            </div>
          </div>
          <div className="hidden aspect-square rounded-lg bg-gradient-to-br from-primary/20 via-primary/10 to-transparent md:block" />
        </div>
      </section>

      {categories.length > 0 && (
        <section className="border-b bg-muted/30">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-6">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/catalogo?categoria=${c.slug}`}
                className="rounded-full border bg-background px-4 py-1.5 text-sm hover:border-primary hover:text-primary"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="flex items-end justify-between">
          <h2 className="font-serif text-3xl font-semibold">Destacados</h2>
          <Link href="/catalogo" className="text-sm text-primary hover:underline">
            Ver todo →
          </Link>
        </div>

        {featured.length === 0 ? (
          <p className="mt-8 rounded-lg border border-dashed bg-muted/30 p-12 text-center text-sm text-muted-foreground">
            Pamela aún no ha marcado productos como destacados. Ve a{" "}
            <Link href="/admin/productos" className="text-primary hover:underline">
              admin/productos
            </Link>{" "}
            para hacerlo.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {featured.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  id: p.id,
                  name: p.name,
                  slug: p.slug,
                  price: p.price.toString(),
                  images: p.images,
                  variants: p.variants,
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
