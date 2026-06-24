import { db } from "@/lib/db";
import type { Prisma, OrderStatus, SaleChannel } from "@prisma/client";

export type OrderFilters = {
  status?: OrderStatus;
  channel?: SaleChannel;
  search?: string;
};

export async function getOrders(filters: OrderFilters = {}) {
  const where: Prisma.OrderWhereInput = {};

  if (filters.status) where.status = filters.status;
  if (filters.channel) where.channel = filters.channel;

  if (filters.search) {
    where.OR = [
      { customer: { name: { contains: filters.search, mode: "insensitive" } } },
      { customer: { phone: { contains: filters.search } } },
    ];
  }

  return db.order.findMany({
    where,
    include: {
      customer: true,
      items: { select: { id: true, quantity: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(id: string) {
  return db.order.findUnique({
    where: { id },
    include: {
      customer: true,
      items: {
        include: {
          product: { include: { images: { take: 1, orderBy: { order: "asc" } } } },
          variant: true,
        },
      },
      invoice: true,
    },
  });
}

export type OrderWithRelations = NonNullable<Awaited<ReturnType<typeof getOrderById>>>;

export async function getOrderStatusCounts() {
  const grouped = await db.order.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const counts: Record<OrderStatus, number> = {
    PENDING: 0,
    CONFIRMED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };
  for (const g of grouped) counts[g.status] = g._count._all;
  return counts;
}
