import { getProducts, getAvailableSizesAndColors } from "@/lib/queries/products";
import { getCategories } from "@/lib/queries/categories";
import { ProductCard } from "@/components/shop/product-card";
import { CatalogFilters } from "./catalog-filters";

export const metadata = { title: "Catálogo" };

type SearchParams = Promise<{
  categoria?: string;
  talla?: string;
  color?: string;
  min?: string;
  max?: string;
}>;

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;

  const [products, categories, available] = await Promise.all([
    getProducts({
      onlyActive: true,
      categorySlug: sp.categoria,
      size: sp.talla,
      color: sp.color,
      minPrice: sp.min ? Number(sp.min) : undefined,
      maxPrice: sp.max ? Number(sp.max) : undefined,
    }),
    getCategories({ onlyActive: true }),
    getAvailableSizesAndColors(),
  ]);

  const selectedCategory = sp.categoria
    ? categories.find((c) => c.slug === sp.categoria)
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-8">
        <h1 className="font-serif text-4xl font-semibold tracking-tight">
          {selectedCategory?.name ?? "Catálogo"}
        </h1>
        {selectedCategory?.description && (
          <p className="mt-2 text-muted-foreground">{selectedCategory.description}</p>
        )}
      </div>

      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside className="hidden md:block">
          <CatalogFilters
            categories={categories}
            sizes={available.sizes}
            colors={available.colors}
            current={{
              categoria: sp.categoria ?? null,
              talla: sp.talla ?? null,
              color: sp.color ?? null,
              min: sp.min ?? null,
              max: sp.max ?? null,
            }}
          />
        </aside>

        <div>
          <div className="mb-4 flex items-center justify-between md:hidden">
            <CatalogFilters
              mobile
              categories={categories}
              sizes={available.sizes}
              colors={available.colors}
              current={{
                categoria: sp.categoria ?? null,
                talla: sp.talla ?? null,
                color: sp.color ?? null,
                min: sp.min ?? null,
                max: sp.max ?? null,
              }}
            />
            <p className="text-sm text-muted-foreground">{products.length} resultados</p>
          </div>

          {products.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/30 p-12 text-center">
              <p className="text-sm text-muted-foreground">
                No hay productos que coincidan con estos filtros.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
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
        </div>
      </div>
    </div>
  );
}
