import { db } from "@/lib/db";
import { ManualSaleForm } from "./manual-sale-form";

export const metadata = { title: "Ventas manuales" };

export default async function VentasManualesPage() {
  const products = await db.product.findMany({
    where: { active: true },
    include: {
      images: { take: 1, orderBy: { order: "asc" } },
      variants: { where: { stock: { gt: 0 } }, orderBy: [{ size: "asc" }, { color: "asc" }] },
      category: { select: { name: true } },
    },
    orderBy: { name: "asc" },
  });

  const productsForForm = products
    .filter((p) => p.variants.length > 0)
    .map((p) => ({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      categoryName: p.category.name,
      imageUrl: p.images[0]?.url ?? null,
      variants: p.variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        colorHex: v.colorHex,
        stock: v.stock,
      })),
    }));

  return (
    <div className="p-8">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        Registrar venta manual
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Registra ventas hechas por Instagram, Facebook, WhatsApp u otros canales.
        Se descuenta stock y se genera factura automáticamente.
      </p>

      <div className="mt-8">
        <ManualSaleForm products={productsForForm} />
      </div>
    </div>
  );
}
