"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";

/**
 * Crea (o devuelve) la factura para una orden.
 * Idempotente: si ya existe, devuelve la existente.
 */
export async function ensureInvoiceForOrder(orderId: string) {
  const existing = await db.invoice.findUnique({ where: { orderId } });
  if (existing) return existing;

  const invoice = await db.invoice.create({
    data: { orderId },
  });
  revalidatePath("/admin/facturas");
  revalidatePath(`/admin/ordenes/${orderId}`);
  return invoice;
}
