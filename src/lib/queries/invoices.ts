import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function getInvoices(search?: string) {
  const where: Prisma.InvoiceWhereInput = {};
  if (search) {
    where.OR = [
      {
        order: {
          customer: { name: { contains: search, mode: "insensitive" } },
        },
      },
      {
        order: { customer: { phone: { contains: search } } },
      },
    ];
  }

  return db.invoice.findMany({
    where,
    include: {
      order: {
        include: {
          customer: { select: { name: true, phone: true } },
        },
      },
    },
    orderBy: { issuedAt: "desc" },
  });
}

export async function getInvoiceById(id: string) {
  return db.invoice.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          customer: true,
          items: true,
        },
      },
    },
  });
}

export async function getInvoiceByOrderId(orderId: string) {
  return db.invoice.findUnique({
    where: { orderId },
    include: {
      order: {
        include: {
          customer: true,
          items: true,
        },
      },
    },
  });
}
