"use server";

import { revalidatePath } from "next/cache";
import type { OrderStatus, SaleChannel } from "@prisma/client";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import {
  checkoutSchema,
  manualSaleSchema,
  type CheckoutInput,
  type ManualSaleInput,
} from "@/lib/schemas";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("No autorizado");
}

type CreateResult =
  | { ok: true; orderId: string; orderNumber: number }
  | { ok: false; error: string; outOfStock?: string[] };

async function createOrderInternal(
  input: { customer: CheckoutInput["customer"]; items: CheckoutInput["items"] },
  channel: SaleChannel,
  status: OrderStatus,
  notes?: string | null,
  shippingMethod?: string | null
): Promise<CreateResult> {
  // Resolver variantes y validar stock dentro de una transacción
  return db.$transaction<CreateResult>(async (tx) => {
    const variantIds = input.items.map((i) => i.variantId);
    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { product: true },
    });

    const variantMap = new Map(variants.map((v) => [v.id, v]));
    const outOfStock: string[] = [];

    for (const item of input.items) {
      const v = variantMap.get(item.variantId);
      if (!v) {
        return { ok: false, error: "Una variante ya no existe" };
      }
      if (!v.product.active) {
        return { ok: false, error: `${v.product.name} ya no está disponible` };
      }
      if (v.stock < item.quantity) {
        outOfStock.push(
          `${v.product.name} (${v.size}/${v.color}): solo ${v.stock} disponibles`
        );
      }
    }

    if (outOfStock.length > 0) {
      return { ok: false, error: "Stock insuficiente", outOfStock };
    }

    // Crear/actualizar cliente
    const customer = await tx.customer.create({
      data: {
        name: input.customer.name,
        phone: input.customer.phone,
        email: input.customer.email || null,
        address: input.customer.address,
        city: input.customer.city || null,
        notes: input.customer.notes || null,
      },
    });

    // Calcular totales y armar items
    let subtotal = 0;
    const orderItems = input.items.map((item) => {
      const v = variantMap.get(item.variantId)!;
      const unitPrice = Number(v.product.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      return {
        quantity: item.quantity,
        unitPrice,
        unitCost: Number(v.product.cost),
        productName: v.product.name,
        variantLabel: `${v.size} / ${v.color}`,
        productId: v.productId,
        variantId: v.id,
      };
    });

    // Descontar stock
    for (const item of input.items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // Crear orden
    const order = await tx.order.create({
      data: {
        status,
        channel,
        subtotal,
        total: subtotal,
        notes: notes || null,
        shippingMethod: shippingMethod || null,
        customerId: customer.id,
        confirmedAt: status === "CONFIRMED" ? new Date() : null,
        items: { create: orderItems },
      },
    });

    // Si la orden nace confirmada (venta manual), generar factura
    if (status === "CONFIRMED") {
      await tx.invoice.create({ data: { orderId: order.id } });
    }

    return { ok: true, orderId: order.id, orderNumber: order.orderNumber };
  });
}

// ============================================================
// Checkout público (cliente final)
// ============================================================
export async function createOrder(input: CheckoutInput): Promise<CreateResult> {
  const data = checkoutSchema.parse(input);

  const result = await createOrderInternal(
    { customer: data.customer, items: data.items },
    "WEB",
    "PENDING",
    data.customer.notes
  );

  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");
  }
  return result;
}

// ============================================================
// Venta manual (admin: IG/FB/WhatsApp)
// ============================================================
export async function createManualSale(input: ManualSaleInput) {
  await requireAdmin();
  const data = manualSaleSchema.parse(input);

  const result = await createOrderInternal(
    { customer: data.customer, items: data.items },
    data.channel,
    "CONFIRMED",
    data.notes,
    data.shippingMethod
  );

  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/admin/ordenes");
    revalidatePath("/admin/ventas-manuales");
  }
  return result;
}

// ============================================================
// Cambio de estado
// ============================================================
export async function updateOrderStatus(orderId: string, newStatus: OrderStatus) {
  await requireAdmin();

  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) return { ok: false as const, error: "Orden no encontrada" };

    // Si pasamos a CANCELLED desde un estado no cancelado, devolvemos stock
    const wasActive = order.status !== "CANCELLED";
    const willCancel = newStatus === "CANCELLED";

    // Si reactivamos una orden cancelada, hay que validar y descontar stock de nuevo
    const wasCancelled = order.status === "CANCELLED";
    const willReactivate = wasCancelled && newStatus !== "CANCELLED";

    if (willReactivate) {
      // Re-validar stock antes de reactivar
      const variants = await tx.productVariant.findMany({
        where: { id: { in: order.items.map((i) => i.variantId) } },
      });
      const map = new Map(variants.map((v) => [v.id, v]));
      for (const item of order.items) {
        const v = map.get(item.variantId);
        if (!v || v.stock < item.quantity) {
          return {
            ok: false as const,
            error: `Stock insuficiente para reactivar esta orden`,
          };
        }
      }
      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { decrement: item.quantity } },
        });
      }
    } else if (wasActive && willCancel) {
      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    await tx.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        confirmedAt:
          newStatus === "CONFIRMED" && !order.confirmedAt ? new Date() : order.confirmedAt,
        deliveredAt:
          newStatus === "DELIVERED" && !order.deliveredAt ? new Date() : order.deliveredAt,
      },
    });

    // Generar factura al confirmar (idempotente)
    if (newStatus === "CONFIRMED") {
      const existing = await tx.invoice.findUnique({ where: { orderId } });
      if (!existing) {
        await tx.invoice.create({ data: { orderId } });
      }
    }

    return { ok: true as const };
  });

  if (result.ok) {
    revalidatePath("/admin/ordenes");
    revalidatePath(`/admin/ordenes/${orderId}`);
    revalidatePath("/admin");
    revalidatePath("/admin/facturas");
  }
  return result;
}
