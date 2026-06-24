import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export type ProductFilters = {
  categorySlug?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  onlyActive?: boolean;
};

export async function getProducts(filters: ProductFilters = {}) {
  const where: Prisma.ProductWhereInput = {};

  if (filters.onlyActive) where.active = true;

  if (filters.categorySlug) {
    where.category = { slug: filters.categorySlug };
  }

  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {};
    if (filters.minPrice !== undefined) where.price.gte = filters.minPrice;
    if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice;
  }

  if (filters.size || filters.color) {
    where.variants = {
      some: {
        ...(filters.size ? { size: filters.size } : {}),
        ...(filters.color ? { color: filters.color } : {}),
        stock: { gt: 0 },
      },
    };
  }

  return db.product.findMany({
    where,
    include: {
      category: true,
      images: { orderBy: { order: "asc" } },
      variants: true,
    },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
  });
}

export async function getFeaturedProducts(limit = 4) {
  return db.product.findMany({
    where: { active: true, featured: true },
    include: {
      category: true,
      images: { orderBy: { order: "asc" }, take: 1 },
      variants: true,
    },
    take: limit,
    orderBy: { createdAt: "desc" },
  });
}

export async function getProductBySlug(slug: string) {
  return db.product.findUnique({
    where: { slug },
    include: {
      category: true,
      images: { orderBy: { order: "asc" } },
      variants: { orderBy: [{ size: "asc" }, { color: "asc" }] },
    },
  });
}

export async function getProductById(id: string) {
  return db.product.findUnique({
    where: { id },
    include: {
      category: true,
      images: { orderBy: { order: "asc" } },
      variants: true,
    },
  });
}

export async function getAvailableSizesAndColors() {
  const variants = await db.productVariant.findMany({
    where: { stock: { gt: 0 }, product: { active: true } },
    select: { size: true, color: true, colorHex: true },
    distinct: ["size", "color"],
  });

  const sizesSet = new Set<string>();
  const colorsMap = new Map<string, string | null>();
  for (const v of variants) {
    sizesSet.add(v.size);
    if (!colorsMap.has(v.color)) colorsMap.set(v.color, v.colorHex);
  }

  return {
    sizes: Array.from(sizesSet).sort(),
    colors: Array.from(colorsMap.entries()).map(([name, hex]) => ({ name, hex })),
  };
}

export type ProductWithRelations = NonNullable<
  Awaited<ReturnType<typeof getProductBySlug>>
>;
