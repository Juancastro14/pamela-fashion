import { db } from "@/lib/db";
import { startOfMonth, endOfMonth } from "date-fns";

export async function getDashboardKPIs() {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const [pendingOrders, monthSales, monthOrders, activeProducts, totalCustomers] =
    await Promise.all([
      db.order.count({ where: { status: "PENDING" } }),
      db.order.aggregate({
        where: {
          status: { not: "CANCELLED" },
          createdAt: { gte: monthStart, lte: monthEnd },
        },
        _sum: { total: true },
      }),
      db.order.count({
        where: {
          status: { not: "CANCELLED" },
          createdAt: { gte: monthStart, lte: monthEnd },
        },
      }),
      db.product.count({ where: { active: true } }),
      db.customer.count(),
    ]);

  return {
    pendingOrders,
    monthSales: Number(monthSales._sum.total ?? 0),
    monthOrders,
    activeProducts,
    totalCustomers,
  };
}

export async function getRecentOrders(limit = 5) {
  return db.order.findMany({
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { name: true } },
      items: { select: { id: true } },
    },
  });
}
