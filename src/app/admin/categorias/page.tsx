import { getCategories } from "@/lib/queries/categories";
import { CategoriesClient } from "./categories-client";

export const metadata = { title: "Categorías" };

export default async function CategoriasPage() {
  const categories = await getCategories();

  return (
    <div className="p-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">Categorías</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organiza tus productos por tipo (vestidos, blusas, etc.)
          </p>
        </div>
      </div>

      <div className="mt-8">
        <CategoriesClient categories={categories} />
      </div>
    </div>
  );
}
