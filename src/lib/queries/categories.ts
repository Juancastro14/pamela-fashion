import { db } from "@/lib/db";

export async function getCategories(options?: { onlyActive?: boolean }) {
  return db.category.findMany({
    where: options?.onlyActive ? { active: true } : undefined,
    orderBy: [{ order: "asc" }, { name: "asc" }],
  });
}

export async function getCategoryBySlug(slug: string) {
  return db.category.findUnique({ where: { slug } });
}

export async function getCategoryById(id: string) {
  return db.category.findUnique({ where: { id } });
}
