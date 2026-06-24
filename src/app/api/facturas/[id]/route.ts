import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { auth } from "@/auth";
import { getInvoiceById } from "@/lib/queries/invoices";
import { getBusinessSettings } from "@/lib/queries/business";
import { InvoicePDF } from "@/lib/pdf/invoice";
import { formatInvoiceNumber } from "@/lib/format";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { id } = await params;
  const invoice = await getInvoiceById(id);
  if (!invoice) {
    return new NextResponse("Factura no encontrada", { status: 404 });
  }

  const business = await getBusinessSettings();

  const buffer = await renderToBuffer(
    InvoicePDF({
      business,
      invoice,
      order: invoice.order,
    })
  );

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${formatInvoiceNumber(invoice.invoiceNumber)}.pdf"`,
      "Cache-Control": "private, max-age=0, no-cache",
    },
  });
}
