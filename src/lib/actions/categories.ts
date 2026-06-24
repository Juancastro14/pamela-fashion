"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { categorySchema, type CategoryInput } from "@/lib/schemas";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("No autorizado");
}

export async function createCategory(input: CategoryInput) {
  await requireAdmin();
  const data = categorySchema.parse(input);

  const exists = await db.category.findFirst({
    where: { OR: [{ slug: data.slug }, { name: data.name }] },
  });
  if (exists) {
    return { ok: false as const, error: "Ya existe una categoría con ese nombre o slug" };
  }

  await db.category.create({
    data: {
      ...data,
      imageUrl: data.imageUrl || null,
      description: data.description || null,
    },
  });
  revalidatePath("/admin/categorias");
  revalidatePath("/catalogo");
  return { ok: true as const };
}

export async function updateCategory(id: string, input: CategoryInput) {
  await requireAdmin();
  const data = categorySchema.parse(input);

  const exists = await db.category.findFirst({
    where: {
      AND: [
        { id: { not: id } },
        { OR: [{ slug: data.slug }, { name: data.name }] },
      ],
    },
  });
  if (exists) {
    return { ok: false as const, error: "Otra categoría ya usa ese nombre o slug" };
  }

  await db.category.update({
    where: { id },
    data: {
      ...data,
      imageUrl: data.imageUrl || null,
      description: data.description || null,
    },
  });
  revalidatePath("/admin/categorias");
  revalidatePath("/catalogo");
  return { ok: true as const };
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  const productCount = await db.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    return {
      ok: false as const,
      error: `No se puede borrar: ${productCount} producto(s) usan esta categoría`,
    };
  }
  await db.category.delete({ where: { id } });
  revalidatePath("/admin/categorias");
  return { ok: true as const };
}
