import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function getCustomers(search?: string) {
  const where: Prisma.CustomerWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
      { email: { contains: search, mode: "insensitive" } },
    ];
  }

  return db.customer.findMany({
    where,
    include: {
      _count: { select: { orders: true } },
      orders: {
        select: { total: true, status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCustomerById(id: string) {
  return db.customer.findUnique({
    where: { id },
    include: {
      orders: {
        include: {
          items: { select: { id: true, quantity: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}
