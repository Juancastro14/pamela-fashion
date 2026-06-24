"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { productSchema, type ProductInput } from "@/lib/schemas";
import { deleteCloudinaryImage } from "@/lib/cloudinary";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("No autorizado");
}

export async function createProduct(input: ProductInput) {
  await requireAdmin();
  const data = productSchema.parse(input);

  const exists = await db.product.findUnique({ where: { slug: data.slug } });
  if (exists) {
    return { ok: false as const, error: "Ya existe un producto con ese slug" };
  }

  // Validar variantes únicas
  const variantKeys = new Set<string>();
  for (const v of data.variants) {
    const key = `${v.size}|${v.color}`;
    if (variantKeys.has(key)) {
      return { ok: false as const, error: `Variante repetida: ${v.size} / ${v.color}` };
    }
    variantKeys.add(key);
  }

  await db.product.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      price: data.price,
      cost: data.cost,
      categoryId: data.categoryId,
      active: data.active,
      featured: data.featured,
      images: {
        create: data.images.map((img, i) => ({
          url: img.url,
          publicId: img.publicId,
          alt: img.alt || null,
          order: i,
        })),
      },
      variants: {
        create: data.variants.map((v) => ({
          size: v.size,
          color: v.color,
          colorHex: v.colorHex || null,
          stock: v.stock,
          sku: v.sku || null,
        })),
      },
    },
  });

  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  revalidatePath("/");
  return { ok: true as const };
}

export async function updateProduct(id: string, input: ProductInput) {
  await requireAdmin();
  const data = productSchema.parse(input);

  const current = await db.product.findUnique({
    where: { id },
    include: { images: true, variants: true },
  });
  if (!current) return { ok: false as const, error: "Producto no encontrado" };

  const exists = await db.product.findFirst({
    where: { slug: data.slug, id: { not: id } },
  });
  if (exists) {
    return { ok: false as const, error: "Otro producto ya usa ese slug" };
  }

  // Variantes duplicadas
  const variantKeys = new Set<string>();
  for (const v of data.variants) {
    const key = `${v.size}|${v.color}`;
    if (variantKeys.has(key)) {
      return { ok: false as const, error: `Variante repetida: ${v.size} / ${v.color}` };
    }
    variantKeys.add(key);
  }

  // Imágenes a borrar de Cloudinary
  const newPublicIds = new Set(data.images.map((i) => i.publicId));
  const toDeleteFromCloudinary = current.images.filter(
    (img) => !newPublicIds.has(img.publicId)
  );

  // Variantes que ya existen (mantener id) vs nuevas
  const currentVariantsById = new Map(current.variants.map((v) => [v.id, v]));
  const incomingVariantIds = new Set(
    data.variants.map((v) => v.id).filter(Boolean) as string[]
  );

  await db.$transaction(async (tx) => {
    // 1. Borrar todas las imágenes y recrear (más simple y seguro)
    await tx.productImage.deleteMany({ where: { productId: id } });
    await tx.productImage.createMany({
      data: data.images.map((img, i) => ({
        productId: id,
        url: img.url,
        publicId: img.publicId,
        alt: img.alt || null,
        order: i,
      })),
    });

    // 2. Borrar variantes que ya no están
    await tx.productVariant.deleteMany({
      where: {
        productId: id,
        id: { notIn: Array.from(incomingVariantIds) },
      },
    });

    // 3. Update existing + create new variants
    for (const v of data.variants) {
      if (v.id && currentVariantsById.has(v.id)) {
        await tx.productVariant.update({
          where: { id: v.id },
          data: {
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || null,
            stock: v.stock,
            sku: v.sku || null,
          },
        });
      } else {
        await tx.productVariant.create({
          data: {
            productId: id,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex || null,
            stock: v.stock,
            sku: v.sku || null,
          },
        });
      }
    }

    // 4. Update product
    await tx.product.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description || null,
        price: data.price,
        cost: data.cost,
        categoryId: data.categoryId,
        active: data.active,
        featured: data.featured,
      },
    });
  });

  // Limpieza en Cloudinary (fuera de la transacción)
  await Promise.all(
    toDeleteFromCloudinary.map((img) => deleteCloudinaryImage(img.publicId))
  );

  revalidatePath("/admin/productos");
  revalidatePath(`/admin/productos/${id}`);
  revalidatePath("/catalogo");
  revalidatePath(`/producto/${data.slug}`);
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  const product = await db.product.findUnique({
    where: { id },
    include: { images: true, orderItems: true },
  });
  if (!product) return { ok: false as const, error: "Producto no encontrado" };

  if (product.orderItems.length > 0) {
    // No borrar productos que tienen órdenes; mejor desactivar
    await db.product.update({
      where: { id },
      data: { active: false },
    });
    revalidatePath("/admin/productos");
    return {
      ok: true as const,
      message: "El producto tiene órdenes asociadas; se desactivó en lugar de borrarse.",
    };
  }

  // Borrar imágenes de Cloudinary
  await Promise.all(product.images.map((img) => deleteCloudinaryImage(img.publicId)));

  await db.product.delete({ where: { id } });
  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return { ok: true as const };
}
