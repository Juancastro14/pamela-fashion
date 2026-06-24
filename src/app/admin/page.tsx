import Link from "next/link";
import { ShoppingCart, Wallet, Package, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDashboardKPIs, getRecentOrders } from "@/lib/queries/dashboard";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_COLORS,
  SALE_CHANNEL_LABELS,
} from "@/lib/constants";
import {
  formatCurrency,
  formatDateTime,
  formatOrderNumber,
} from "@/lib/format";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const [kpis, recent] = await Promise.all([
    getDashboardKPIs(),
    getRecentOrders(8),
  ]);

  const cards = [
    {
      label: "Órdenes pendientes",
      value: kpis.pendingOrders.toString(),
      icon: ShoppingCart,
      href: "/admin/ordenes?estado=PENDING",
      tint: "text-amber-600 bg-amber-50",
    },
    {
      label: "Ventas del mes",
      value: formatCurrency(kpis.monthSales),
      sub: `${kpis.monthOrders} órdenes`,
      icon: Wallet,
      href: "/admin/contabilidad",
      tint: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Productos activos",
      value: kpis.activeProducts.toString(),
      icon: Package,
      href: "/admin/productos",
      tint: "text-blue-600 bg-blue-50",
    },
    {
      label: "Clientes",
      value: kpis.totalCustomers.toString(),
      icon: Users,
      href: "/admin/clientes",
      tint: "text-fuchsia-600 bg-fuchsia-50",
    },
  ];

  return (
    <div className="p-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Resumen del mes en curso.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}>
              <Card className="transition-colors hover:bg-accent/40">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {c.label}
                  </CardTitle>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-md ${c.tint}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold">{c.value}</p>
                  {c.sub && (
                    <p className="text-xs text-muted-foreground">{c.sub}</p>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="mt-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Órdenes recientes</CardTitle>
              <Link
                href="/admin/ordenes"
                className="text-sm text-primary hover:underline"
              >
                Ver todas →
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Aún no hay órdenes. Cuando tus clientes ordenen, aparecerán aquí.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Orden</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Canal</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Fecha</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>
                        <Link
                          href={`/admin/ordenes/${o.id}`}
                          className="font-mono font-medium text-primary hover:underline"
                        >
                          {formatOrderNumber(o.orderNumber)}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm">{o.customer.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {SALE_CHANNEL_LABELS[o.channel]}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={ORDER_STATUS_COLORS[o.status]}>
                          {ORDER_STATUS_LABELS[o.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(o.total)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTime(o.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
