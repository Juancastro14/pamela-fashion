import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getProducts } from "@/lib/queries/products";
import { formatCurrency } from "@/lib/format";
import { ProductSearch } from "./product-search";

export const metadata = { title: "Productos" };

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const products = await getProducts({ search: q });

  return (
    <div className="p-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">Productos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.length} producto{products.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/productos/nuevo">
            <Plus className="h-4 w-4" />
            Nuevo producto
          </Link>
        </Button>
      </div>

      <div className="mt-6">
        <ProductSearch defaultValue={q ?? ""} />
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16" />
              <TableHead>Producto</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-center">Stock</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  {q ? "Ningún producto coincide con esa búsqueda." : "Aún no hay productos. Crea el primero."}
                </TableCell>
              </TableRow>
            ) : (
              products.map((p) => {
                const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
                const firstImage = p.images[0];
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link
                        href={`/admin/productos/${p.id}`}
                        className="block h-12 w-12 overflow-hidden rounded-md bg-muted"
                      >
                        {firstImage ? (
                          <Image
                            src={firstImage.url}
                            alt={p.name}
                            width={48}
                            height={48}
                            className="h-12 w-12 object-cover"
                          />
                        ) : null}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/admin/productos/${p.id}`}
                        className="font-medium hover:underline"
                      >
                        {p.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{p.slug}</p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.category.name}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(p.price)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={totalStock > 0 ? "secondary" : "destructive"}>
                        {totalStock}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant={p.active ? "default" : "secondary"} className="w-fit">
                          {p.active ? "Activo" : "Inactivo"}
                        </Badge>
                        {p.featured && (
                          <Badge variant="outline" className="w-fit">
                            Destacado
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
