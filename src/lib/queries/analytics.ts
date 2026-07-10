import { db } from "@/lib/db";
import type { SaleChannel } from "@prisma/client";

export type Granularity = "day" | "month" | "year";

export type DateRange = { from: Date; to: Date };

export function pickGranularity(range: DateRange): Granularity {
  const ms = range.to.getTime() - range.from.getTime();
  const days = ms / (1000 * 60 * 60 * 24);
  if (days <= 62) return "day";
  if (days <= 730) return "month";
  return "year";
}

/**
 * Ventas agrupadas por período (día / mes / año).
 * Se excluyen órdenes canceladas.
 */
export async function getSalesByPeriod(range: DateRange, granularity: Granularity) {
  const trunc =
    granularity === "day" ? "day" : granularity === "month" ? "month" : "year";

  const rows = await db.$queryRawUnsafe<
    { bucket: Date; total: number; orders: number }[]
  >(`
    SELECT
      date_trunc('${trunc}', "createdAt") AS bucket,
      COALESCE(SUM("total"), 0)::float AS total,
      COUNT(*)::int AS orders
    FROM "Order"
    WHERE "status" != 'CANCELLED'
      AND "createdAt" >= $1
      AND "createdAt" <= $2
    GROUP BY bucket
    ORDER BY bucket ASC
  `, range.from, range.to);

  return rows.map((r) => ({
    bucket: new Date(r.bucket),
    total: Number(r.total),
    orders: Number(r.orders),
  }));
}

/**
 * Resumen agregado por canal en un rango.
 */
export async function getSalesByChannel(range: DateRange) {
  const grouped = await db.order.groupBy({
    by: ["channel"],
    where: {
      status: { not: "CANCELLED" },
      createdAt: { gte: range.from, lte: range.to },
    },
    _sum: { total: true },
    _count: { _all: true },
  });

  const result: { channel: SaleChannel; total: number; count: number }[] = [
    "WEB",
    "INSTAGRAM",
    "FACEBOOK",
    "TIKTOK",
    "WHATSAPP",
    "OTHER",
  ].map((ch) => ({
    channel: ch as SaleChannel,
    total: 0,
    count: 0,
  }));

  for (const g of grouped) {
    const item = result.find((r) => r.channel === g.channel);
    if (item) {
      item.total = Number(g._sum.total ?? 0);
      item.count = g._count._all;
    }
  }

  return result;
}

/**
 * Productos más vendidos en un rango (por cantidad y por ingresos).
 */
export async function getTopProducts(range: DateRange, limit = 10) {
  const grouped = await db.orderItem.groupBy({
    by: ["productId", "productName"],
    where: {
      order: {
        status: { not: "CANCELLED" },
        createdAt: { gte: range.from, lte: range.to },
      },
    },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit,
  });

  // Calcular revenue por separado para no perder precisión con Decimal*Int
  const productIds = grouped.map((g) => g.productId);
  const revenueByProduct = await db.$queryRawUnsafe<
    { productId: string; revenue: number }[]
  >(`
    SELECT "productId", COALESCE(SUM("quantity" * "unitPrice"), 0)::float AS revenue
    FROM "OrderItem" oi
    WHERE "productId" = ANY($1)
      AND EXISTS (
        SELECT 1 FROM "Order" o
        WHERE o.id = oi."orderId"
          AND o.status != 'CANCELLED'
          AND o."createdAt" >= $2
          AND o."createdAt" <= $3
      )
    GROUP BY "productId"
  `, productIds, range.from, range.to);

  const revMap = new Map(revenueByProduct.map((r) => [r.productId, Number(r.revenue)]));

  return grouped.map((g) => ({
    productId: g.productId,
    productName: g.productName,
    quantity: g._sum.quantity ?? 0,
    revenue: revMap.get(g.productId) ?? 0,
  }));
}

/**
 * Margen por producto: ingresos - costos en el rango.
 */
export async function getProfitMargin(range: DateRange) {
  const rows = await db.$queryRawUnsafe<
    {
      productId: string;
      productName: string;
      quantity: number;
      revenue: number;
      cost: number;
    }[]
  >(`
    SELECT
      oi."productId",
      oi."productName",
      SUM(oi."quantity")::int AS quantity,
      COALESCE(SUM(oi."quantity" * oi."unitPrice"), 0)::float AS revenue,
      COALESCE(SUM(oi."quantity" * oi."unitCost"), 0)::float AS cost
    FROM "OrderItem" oi
    INNER JOIN "Order" o ON o.id = oi."orderId"
    WHERE o.status != 'CANCELLED'
      AND o."createdAt" >= $1
      AND o."createdAt" <= $2
    GROUP BY oi."productId", oi."productName"
    ORDER BY (COALESCE(SUM(oi."quantity" * oi."unitPrice"), 0) - COALESCE(SUM(oi."quantity" * oi."unitCost"), 0)) DESC
  `, range.from, range.to);

  return rows.map((r) => ({
    productId: r.productId,
    productName: r.productName,
    quantity: Number(r.quantity),
    revenue: Number(r.revenue),
    cost: Number(r.cost),
    profit: Number(r.revenue) - Number(r.cost),
    marginPct: Number(r.revenue) > 0
      ? ((Number(r.revenue) - Number(r.cost)) / Number(r.revenue)) * 100
      : 0,
  }));
}

/**
 * Totales generales del rango (para los KPI cards de la página).
 */
export async function getAnalyticsKPIs(range: DateRange) {
  const [revenueAgg, orderCount, customerCount, marginRows] = await Promise.all([
    db.order.aggregate({
      where: {
        status: { not: "CANCELLED" },
        createdAt: { gte: range.from, lte: range.to },
      },
      _sum: { total: true },
    }),
    db.order.count({
      where: {
        status: { not: "CANCELLED" },
        createdAt: { gte: range.from, lte: range.to },
      },
    }),
    db.order
      .findMany({
        where: {
          status: { not: "CANCELLED" },
          createdAt: { gte: range.from, lte: range.to },
        },
        distinct: ["customerId"],
        select: { customerId: true },
      })
      .then((rows) => rows.length),
    db.$queryRawUnsafe<{ revenue: number; cost: number }[]>(`
      SELECT
        COALESCE(SUM(oi."quantity" * oi."unitPrice"), 0)::float AS revenue,
        COALESCE(SUM(oi."quantity" * oi."unitCost"), 0)::float AS cost
      FROM "OrderItem" oi
      INNER JOIN "Order" o ON o.id = oi."orderId"
      WHERE o.status != 'CANCELLED'
        AND o."createdAt" >= $1
        AND o."createdAt" <= $2
    `, range.from, range.to),
  ]);

  const revenue = Number(revenueAgg._sum.total ?? 0);
  const totalCost = Number(marginRows[0]?.cost ?? 0);
  const profit = revenue - totalCost;

  return {
    revenue,
    cost: totalCost,
    profit,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : 0,
    orderCount,
    customerCount,
    avgOrderValue: orderCount > 0 ? revenue / orderCount : 0,
  };
}
