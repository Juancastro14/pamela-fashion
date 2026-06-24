import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategories } from "@/lib/queries/categories";
import { ProductForm } from "../product-form";

export const metadata = { title: "Nuevo producto" };

export default async function NuevoProductoPage() {
  const categories = await getCategories({ onlyActive: true });

  if (categories.length === 0) {
    return (
      <div className="p-8">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          Nuevo producto
        </h1>
        <p className="mt-4 text-muted-foreground">
          Primero necesitas crear al menos una categoría activa.{" "}
          <Link href="/admin/categorias" className="text-primary hover:underline">
            Ir a categorías →
          </Link>
        </p>
      </div>
    );
  }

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
        Nuevo producto
      </h1>

      <div className="mt-6">
        <ProductForm categories={categories} />
      </div>
    </div>
  );
}
