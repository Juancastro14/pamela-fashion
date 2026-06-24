import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import type {
  Invoice,
  Order,
  OrderItem,
  Customer,
  BusinessSettings,
} from "@prisma/client";
import { formatCurrency, formatDate, formatInvoiceNumber, formatOrderNumber } from "@/lib/format";
import { SALE_CHANNEL_LABELS } from "@/lib/constants";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1f1f1f",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 30,
    borderBottom: "2pt solid #d4365f",
    paddingBottom: 16,
  },
  businessName: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: "#d4365f",
  },
  businessMeta: {
    marginTop: 4,
    fontSize: 9,
    color: "#6b7280",
    lineHeight: 1.5,
  },
  invoiceTitle: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
  },
  invoiceMeta: {
    marginTop: 6,
    fontSize: 9,
    color: "#6b7280",
    textAlign: "right",
    lineHeight: 1.5,
  },
  invoiceNumber: {
    marginTop: 4,
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
  },
  twoCols: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    gap: 24,
  },
  block: {
    flex: 1,
  },
  blockTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#6b7280",
    marginBottom: 4,
  },
  blockText: {
    fontSize: 10,
    lineHeight: 1.4,
  },
  table: {
    marginTop: 8,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottom: "1pt solid #d1d5db",
    paddingBottom: 6,
    marginBottom: 6,
  },
  tableHeaderCell: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: "#6b7280",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 6,
    borderBottom: "0.5pt solid #f3f4f6",
  },
  colItem: { flex: 4 },
  colQty: { flex: 1, textAlign: "center" },
  colPrice: { flex: 1.5, textAlign: "right" },
  colTotal: { flex: 1.5, textAlign: "right" },
  productName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
  },
  variantLabel: {
    fontSize: 9,
    color: "#6b7280",
    marginTop: 1,
  },
  totals: {
    marginTop: 16,
    alignSelf: "flex-end",
    width: 220,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  totalLabel: { color: "#6b7280" },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 8,
    marginTop: 4,
    borderTop: "1pt solid #1f1f1f",
  },
  grandTotalLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
  },
  grandTotalValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
  },
  notesBox: {
    marginTop: 24,
    padding: 12,
    backgroundColor: "#f9fafb",
    borderRadius: 4,
  },
  notesTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    color: "#6b7280",
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    paddingTop: 12,
    borderTop: "0.5pt solid #d1d5db",
    fontSize: 8,
    color: "#9ca3af",
    textAlign: "center",
  },
});

export type InvoicePDFProps = {
  business: BusinessSettings;
  invoice: Invoice;
  order: Order & { customer: Customer; items: OrderItem[] };
};

export function InvoicePDF({ business, invoice, order }: InvoicePDFProps) {
  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.businessName}>{business.name}</Text>
            <View style={styles.businessMeta}>
              {business.rnc && <Text>RNC: {business.rnc}</Text>}
              {business.phone && <Text>Tel: {business.phone}</Text>}
              {business.email && <Text>{business.email}</Text>}
              {business.address && <Text>{business.address}</Text>}
            </View>
          </View>
          <View>
            <Text style={styles.invoiceTitle}>FACTURA</Text>
            <Text style={styles.invoiceNumber}>
              {formatInvoiceNumber(invoice.invoiceNumber)}
            </Text>
            <View style={styles.invoiceMeta}>
              <Text>Fecha: {formatDate(invoice.issuedAt)}</Text>
              <Text>Orden: {formatOrderNumber(order.orderNumber)}</Text>
              <Text>Canal: {SALE_CHANNEL_LABELS[order.channel]}</Text>
            </View>
          </View>
        </View>

        <View style={styles.twoCols}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Facturado a</Text>
            <Text style={[styles.blockText, { fontFamily: "Helvetica-Bold" }]}>
              {order.customer.name}
            </Text>
            <Text style={styles.blockText}>{order.customer.phone}</Text>
            {order.customer.email && (
              <Text style={styles.blockText}>{order.customer.email}</Text>
            )}
          </View>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Dirección de entrega</Text>
            <Text style={styles.blockText}>{order.customer.address}</Text>
            {order.customer.city && (
              <Text style={styles.blockText}>{order.customer.city}</Text>
            )}
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colItem]}>Producto</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>Cant.</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>
              Precio
            </Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Total</Text>
          </View>
          {order.items.map((item) => (
            <View key={item.id} style={styles.tableRow}>
              <View style={styles.colItem}>
                <Text style={styles.productName}>{item.productName}</Text>
                <Text style={styles.variantLabel}>{item.variantLabel}</Text>
              </View>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colPrice}>
                {formatCurrency(item.unitPrice.toString())}
              </Text>
              <Text style={styles.colTotal}>
                {formatCurrency(Number(item.unitPrice) * item.quantity)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal</Text>
            <Text>{formatCurrency(order.subtotal.toString())}</Text>
          </View>
          <View style={styles.grandTotalRow}>
            <Text style={styles.grandTotalLabel}>TOTAL</Text>
            <Text style={styles.grandTotalValue}>
              {formatCurrency(order.total.toString())}
            </Text>
          </View>
        </View>

        {order.notes && (
          <View style={styles.notesBox}>
            <Text style={styles.notesTitle}>Notas</Text>
            <Text>{order.notes}</Text>
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>
            Gracias por tu compra
            {business.instagram ? ` · IG ${business.instagram}` : ""}
            {business.whatsapp ? ` · WhatsApp ${business.whatsapp}` : ""}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
