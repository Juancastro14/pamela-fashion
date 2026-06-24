import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCustomers } from "@/lib/queries/customers";
import { formatCurrency, formatDate } from "@/lib/format";
import { CustomerSearch } from "./customer-search";

export const metadata = { title: "Clientes" };

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const customers = await getCustomers(q);

  return (
    <div className="p-8">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Clientes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {customers.length} cliente{customers.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="mt-6">
        <CustomerSearch defaultValue={q ?? ""} />
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-center">Órdenes</TableHead>
              <TableHead className="text-right">Total gastado</TableHead>
              <TableHead>Cliente desde</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  {q ? "Ningún cliente coincide." : "Sin clientes aún."}
                </TableCell>
              </TableRow>
            ) : (
              customers.map((c) => {
                const totalSpent = c.orders
                  .filter((o) => o.status !== "CANCELLED")
                  .reduce((s, o) => s + Number(o.total), 0);
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link
                        href={`/admin/clientes/${c.id}`}
                        className="font-medium hover:text-primary"
                      >
                        {c.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{c.phone}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.email ?? "—"}
                    </TableCell>
                    <TableCell className="text-center">{c._count.orders}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(totalSpent)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(c.createdAt)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
