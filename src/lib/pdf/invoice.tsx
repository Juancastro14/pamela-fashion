import {
  Document,
  Page,
  Text,
  View,
  Image,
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

const BRAND = "#d4365f";
const MUTED = "#6b7280";
const BORDER = "#e5e7eb";
const SUBTLE_BG = "#f9fafb";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    paddingBottom: 60,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1f1f1f",
  },

  // ============ HEADER ============
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  logo: {
    width: 110,
    height: 110,
    objectFit: "contain",
  },
  brandTextBlock: {
    flex: 1,
  },
  businessName: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    color: BRAND,
  },

  headerRight: {
    alignItems: "flex-end",
  },
  invoiceTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 2,
    color: "#1f1f1f",
  },
  invoiceNumber: {
    marginTop: 2,
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: BRAND,
  },
  metaRow: {
    flexDirection: "row",
    gap: 4,
    fontSize: 9,
    color: MUTED,
    marginTop: 3,
  },
  metaLabel: {
    color: MUTED,
  },
  metaValue: {
    color: "#1f1f1f",
    fontFamily: "Helvetica-Bold",
  },

  divider: {
    height: 2,
    backgroundColor: BRAND,
    marginBottom: 22,
  },

  // ============ INFO BLOCKS ============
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
    color: MUTED,
    marginBottom: 6,
  },
  blockNameBold: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10.5,
    marginBottom: 2,
  },
  blockText: {
    fontSize: 10,
    lineHeight: 1.4,
    color: "#1f1f1f",
  },
  blockMuted: {
    fontSize: 9.5,
    lineHeight: 1.4,
    color: MUTED,
  },

  // ============ ITEMS TABLE ============
  table: { marginTop: 4 },
  tableHeader: {
    flexDirection: "row",
    borderBottom: `1pt solid ${BORDER}`,
    paddingBottom: 6,
    marginBottom: 6,
  },
  tableHeaderCell: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: MUTED,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 7,
    borderBottom: `0.5pt solid ${SUBTLE_BG}`,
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
    fontSize: 8.5,
    color: MUTED,
    marginTop: 1,
  },

  // ============ TOTALS ============
  totals: {
    marginTop: 18,
    alignSelf: "flex-end",
    width: 240,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  totalLabel: { color: MUTED },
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

  // ============ NOTES ============
  notesBox: {
    marginTop: 24,
    padding: 12,
    backgroundColor: SUBTLE_BG,
    borderRadius: 4,
  },
  notesTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    color: MUTED,
    marginBottom: 4,
  },

  // ============ FOOTER ============
  footer: {
    position: "absolute",
    bottom: 25,
    left: 40,
    right: 40,
    paddingTop: 10,
    borderTop: `0.5pt solid ${BORDER}`,
    alignItems: "center",
  },
  footerContact: {
    flexDirection: "row",
    fontSize: 8.5,
    color: "#1f1f1f",
    marginBottom: 3,
  },
  footerSeparator: {
    color: "#cbd5e1",
    paddingHorizontal: 5,
  },
  footerMuted: {
    fontSize: 8,
    color: "#9ca3af",
  },
});

export type InvoicePDFProps = {
  business: BusinessSettings;
  invoice: Invoice;
  order: Order & { customer: Customer; items: OrderItem[] };
};

function FooterContact({ business }: { business: BusinessSettings }) {
  const items: string[] = [];
  if (business.rnc) items.push(`RNC ${business.rnc}`);
  if (business.phone) items.push(`Tel ${business.phone}`);
  if (business.whatsapp) items.push(`WhatsApp ${business.whatsapp}`);
  if (business.email) items.push(business.email);
  if (business.instagram) items.push(`IG ${business.instagram}`);
  if (business.address) items.push(business.address);

  if (items.length === 0) return null;

  return (
    <View style={styles.footerContact}>
      {items.map((item, i) => (
        <Text key={i}>
          {i > 0 ? <Text style={styles.footerSeparator}> · </Text> : null}
          {item}
        </Text>
      ))}
    </View>
  );
}

export function InvoicePDF({ business, invoice, order }: InvoicePDFProps) {
  const showName = business.showNameInInvoice;
  const hasLogo = !!business.logoUrl;
  const shippingDisplay = order.shippingMethod || "Coordinada con el cliente";

  return (
    <Document>
      <Page size="LETTER" style={styles.page}>
        {/* ============ HEADER ============ */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {hasLogo ? (
              <Image src={business.logoUrl as string} style={styles.logo} />
            ) : null}
            {showName && (
              <View style={styles.brandTextBlock}>
                <Text style={styles.businessName}>{business.name}</Text>
              </View>
            )}
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.invoiceTitle}>FACTURA</Text>
            <Text style={styles.invoiceNumber}>
              {formatInvoiceNumber(invoice.invoiceNumber)}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Fecha:</Text>
              <Text style={styles.metaValue}>{formatDate(invoice.issuedAt)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Orden:</Text>
              <Text style={styles.metaValue}>
                {formatOrderNumber(order.orderNumber)}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Canal:</Text>
              <Text style={styles.metaValue}>
                {SALE_CHANNEL_LABELS[order.channel]}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        {/* ============ INFO BLOCKS ============ */}
        <View style={styles.twoCols}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Facturado a</Text>
            <Text style={styles.blockNameBold}>{order.customer.name}</Text>
            <Text style={styles.blockText}>{order.customer.phone}</Text>
            {order.customer.email && (
              <Text style={styles.blockMuted}>{order.customer.email}</Text>
            )}
          </View>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Entrega</Text>
            <Text style={styles.blockText}>{shippingDisplay}</Text>
          </View>
        </View>

        {/* ============ ITEMS ============ */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCell, styles.colItem]}>Producto</Text>
            <Text style={[styles.tableHeaderCell, styles.colQty]}>Cant.</Text>
            <Text style={[styles.tableHeaderCell, styles.colPrice]}>Precio</Text>
            <Text style={[styles.tableHeaderCell, styles.colTotal]}>Total</Text>
          </View>
          {order.items.map((item) => (
            <View key={item.id} style={styles.tableRow}>
              <View style={styles.colItem}>
                <Text style={styles.productName}>{item.productName}</Text>
                {item.variantLabel && item.variantLabel !== "Único / N/A" && (
                  <Text style={styles.variantLabel}>{item.variantLabel}</Text>
                )}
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

        {/* ============ TOTALS ============ */}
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

        {/* ============ NOTES ============ */}
        {order.notes && (
          <View style={styles.notesBox}>
            <Text style={styles.notesTitle}>Notas</Text>
            <Text style={styles.blockText}>{order.notes}</Text>
          </View>
        )}

        {/* ============ FOOTER ============ */}
        <View style={styles.footer} fixed>
          <FooterContact business={business} />
          <Text style={styles.footerMuted}>Gracias por tu compra</Text>
        </View>
      </Page>
    </Document>
  );
}
