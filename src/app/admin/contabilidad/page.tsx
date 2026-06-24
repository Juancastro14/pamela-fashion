import { startOfMonth, endOfMonth, parseISO, isValid, format } from "date-fns";
import {
  Wallet,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  getAnalyticsKPIs,
  getProfitMargin,
  getSalesByChannel,
  getSalesByPeriod,
  getTopProducts,
  pickGranularity,
  type Granularity,
} from "@/lib/queries/analytics";
import { formatCurrency } from "@/lib/format";
import { SALE_CHANNEL_LABELS } from "@/lib/constants";
import { DateRangePicker } from "./date-range-picker";
import { SalesChart } from "./sales-chart";
import { ChannelChart } from "./channel-chart";

export const metadata = { title: "Contabilidad" };

type SearchParams = Promise<{ from?: string; to?: string }>;

function parseRange(sp: { from?: string; to?: string }) {
  const now = new Date();
  let from = startOfMonth(now);
  let to = endOfMonth(now);

  if (sp.from) {
    const p = parseISO(sp.from);
    if (isValid(p)) from = p;
  }
  if (sp.to) {
    const p = parseISO(sp.to);
    if (isValid(p)) to = p;
  }
  // Asegurar que "to" incluya todo el día
  to = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999);
  return { from, to };
}

function bucketLabel(date: Date, g: Granularity) {
  if (g === "day") return format(date, "dd MMM");
  if (g === "month") return format(date, "MMM yyyy");
  return format(date, "yyyy");
}

export default async function ContabilidadPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const range = parseRange(sp);
  const granularity = pickGranularity(range);

  const [kpis, series, byChannel, topProducts, margin] = await Promise.all([
    getAnalyticsKPIs(range),
    getSalesByPeriod(range, granularity),
    getSalesByChannel(range),
    getTopProducts(range, 10),
    getProfitMargin(range),
  ]);

  const seriesData = series.map((p) => ({
    label: bucketLabel(p.bucket, granularity),
    total: p.total,
    orders: p.orders,
  }));

  const channelData = byChannel
    .filter((c) => c.total > 0)
    .map((c) => ({
      channel: SALE_CHANNEL_LABELS[c.channel],
      value: c.total,
      count: c.count,
    }));

  const kpiCards = [
    {
      label: "Ingresos",
      value: formatCurrency(kpis.revenue),
      sub: `${kpis.orderCount} órdenes`,
      icon: Wallet,
      tint: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Ganancia neta",
      value: formatCurrency(kpis.profit),
      sub: `Margen ${kpis.marginPct.toFixed(1)}%`,
      icon: TrendingUp,
      tint: "text-fuchsia-600 bg-fuchsia-50",
    },
    {
      label: "Ticket promedio",
      value: formatCurrency(kpis.avgOrderValue),
      sub: `${kpis.orderCount} órdenes`,
      icon: ShoppingCart,
      tint: "text-blue-600 bg-blue-50",
    },
    {
      label: "Clientes únicos",
      value: kpis.customerCount.toString(),
      sub: "compraron en el rango",
      icon: Users,
      tint: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            Contabilidad
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Reportes de ventas y margen. Excluye órdenes canceladas.
          </p>
        </div>
        <DateRangePicker
          from={range.from.toISOString().slice(0, 10)}
          to={range.to.toISOString().slice(0, 10)}
        />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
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
                <p className="text-xs text-muted-foreground">{c.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ingresos</CardTitle>
            <p className="text-xs text-muted-foreground">
              Agrupado por {granularity === "day" ? "día" : granularity === "month" ? "mes" : "año"}
            </p>
          </CardHeader>
          <CardContent>
            <SalesChart data={seriesData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ventas por canal</CardTitle>
          </CardHeader>
          <CardContent>
            {channelData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Sin ventas en el rango.
              </p>
            ) : (
              <ChannelChart data={channelData} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top 10 productos vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Sin ventas en el rango.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-center">Unidades</TableHead>
                    <TableHead className="text-right">Ingresos</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((p, i) => (
                    <TableRow key={p.productId}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">
                            {(i + 1).toString().padStart(2, "0")}
                          </span>
                          {p.productName}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">{p.quantity}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(p.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Margen por producto</CardTitle>
            <p className="text-xs text-muted-foreground">
              Asegúrate de tener el costo definido en cada producto.
            </p>
          </CardHeader>
          <CardContent>
            {margin.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Sin ventas en el rango.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Ingresos</TableHead>
                    <TableHead className="text-right">Ganancia</TableHead>
                    <TableHead className="text-center">Margen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {margin.map((m) => (
                    <TableRow key={m.productId}>
                      <TableCell className="font-medium">{m.productName}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(m.revenue)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(m.profit)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={m.marginPct >= 30 ? "default" : "secondary"}
                          className={m.marginPct < 0 ? "bg-rose-100 text-rose-800" : ""}
                        >
                          {m.marginPct.toFixed(0)}%
                        </Badge>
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
