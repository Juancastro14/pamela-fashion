import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getProductById } from "@/lib/queries/products";
import { getCategories } from "@/lib/queries/categories";
import { ProductForm } from "../product-form";

export const metadata = { title: "Editar producto" };

export default async function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    getProductById(id),
    getCategories({ onlyActive: true }),
  ]);

  if (!product) notFound();

  return (
    <div className="p-8">
      <Link
        href="/admin/productos"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a productos
      </Link>
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        {product.name}
      </h1>

      <div className="mt-6">
        <ProductForm
          categories={categories}
          initial={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            price: Number(product.price),
            cost: Number(product.cost),
            categoryId: product.categoryId,
            active: product.active,
            featured: product.featured,
            images: product.images.map((i) => ({
              url: i.url,
              publicId: i.publicId,
              alt: i.alt,
            })),
            variants: product.variants.map((v) => ({
              id: v.id,
              size: v.size,
              color: v.color,
              colorHex: v.colorHex,
              stock: v.stock,
              sku: v.sku,
            })),
          }}
        />
      </div>
    </div>
  );
}
