import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getInvoices } from "@/lib/queries/invoices";
import {
  formatCurrency,
  formatDate,
  formatInvoiceNumber,
  formatOrderNumber,
} from "@/lib/format";
import { InvoicesSearch } from "./invoices-search";

export const metadata = { title: "Facturas" };

export default async function FacturasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const invoices = await getInvoices(q);

  return (
    <div className="p-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Facturas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Las facturas se generan automáticamente al confirmar una orden o
          registrar una venta manual.
        </p>
      </div>

      <div className="mt-6">
        <InvoicesSearch defaultValue={q ?? ""} />
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Factura</TableHead>
              <TableHead>Orden</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Emitida</TableHead>
              <TableHead className="w-32" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  {q
                    ? "Sin facturas que coincidan."
                    : "Aún no hay facturas. Confirma una orden o registra una venta manual."}
                </TableCell>
              </TableRow>
            ) : (
              invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono font-medium">
                    {formatInvoiceNumber(inv.invoiceNumber)}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/ordenes/${inv.orderId}`}
                      className="font-mono text-sm text-primary hover:underline"
                    >
                      {formatOrderNumber(inv.order.orderNumber)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium">
                      {inv.order.customer.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {inv.order.customer.phone}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(inv.order.total)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(inv.issuedAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" asChild>
                        <a
                          href={`/api/facturas/${inv.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <FileText className="h-4 w-4" />
                          Ver
                        </a>
                      </Button>
                      <Button size="sm" asChild>
                        <a href={`/api/facturas/${inv.id}?download=1`} download>
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
