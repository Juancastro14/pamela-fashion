/**
 * Importa el Excel "Plantilla_Envios_Provincia_GioFashionRD.xlsx" al sistema.
 *
 * - Crea (o reusa) una categoría "Histórico" oculta del catálogo.
 * - Crea un producto por cada nombre único, inactivo, con una variante "Único/N/A" stock 0.
 * - Crea un cliente por cada nombre único; teléfono "sin teléfono" si no hay.
 * - Crea una orden por cada fila con la fecha real del Excel.
 * - Genera factura por cada orden.
 *
 * Uso:
 *   npx tsx scripts/import-excel.ts --dry-run   (solo muestra qué se importaría)
 *   npx tsx scripts/import-excel.ts             (ejecuta la importación)
 */

import "dotenv/config";
import * as XLSX from "xlsx";
import path from "node:path";
import { PrismaClient, type OrderStatus } from "@prisma/client";

const db = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");

const FILE = path.resolve(
  process.cwd(),
  "Plantilla_Envios_Provincia_GioFashionRD.xlsx"
);
const CATEGORY_SLUG = "historico";
const CATEGORY_NAME = "Histórico";
const PHONE_PLACEHOLDER = "sin teléfono";

type ExcelRow = {
  "Fecha Envío"?: number | null;
  Cliente?: string | null;
  "Método (Transferencia/Efectivo)"?: string | null;
  Banco?: string | null;
  "Referencia/Voucher"?: string | null;
  Teléfono?: string | null;
  Provincia?: string | null;
  Municipio?: string | null;
  Producto?: string | null;
  "Valor Venta (RD$)"?: number | null;
  Paquetería?: string | null;
  "No. Guía/Recibo"?: string | null;
  "Estado Entrega"?: string | null;
  "Pago Verificado"?: string | null;
  "Recibo Guardado"?: string | null;
  Observaciones?: string | null;
};

type ParsedRow = {
  fecha: Date;
  cliente: string;
  metodo: string | null;
  banco: string | null;
  referencia: string | null;
  telefono: string;
  provincia: string;
  municipio: string;
  producto: string;
  valor: number;
  paqueteria: string | null;
  guia: string | null;
  estado: string | null;
  observaciones: string | null;
};

function clean(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

function excelDateToJs(serial: number): Date {
  // Excel serial → JS Date. 25569 = días entre 1900-01-01 y 1970-01-01 (ajustado por leap year bug).
  return new Date(Math.round((serial - 25569) * 86400 * 1000));
}

function parseRow(raw: ExcelRow): ParsedRow | null {
  const cliente = clean(raw["Cliente"]);
  const producto = clean(raw["Producto"]);
  const valor = raw["Valor Venta (RD$)"];
  const fechaSerial = raw["Fecha Envío"];

  if (!cliente || !producto || !valor || !fechaSerial) return null;
  if (typeof valor !== "number" || valor <= 0) return null;
  if (typeof fechaSerial !== "number") return null;

  const telRaw = clean(raw["Teléfono"]);
  const telefono =
    !telRaw || telRaw.toUpperCase().includes("XXX")
      ? PHONE_PLACEHOLDER
      : telRaw;

  return {
    fecha: excelDateToJs(fechaSerial),
    cliente,
    metodo: clean(raw["Método (Transferencia/Efectivo)"]),
    banco: clean(raw["Banco"]),
    referencia: clean(raw["Referencia/Voucher"]),
    telefono,
    provincia: clean(raw["Provincia"]) ?? "",
    municipio: clean(raw["Municipio"]) ?? "",
    producto,
    valor,
    paqueteria: clean(raw["Paquetería"]),
    guia: clean(raw["No. Guía/Recibo"]),
    estado: clean(raw["Estado Entrega"]),
    observaciones: clean(raw["Observaciones"]),
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function buildOrderNotes(r: ParsedRow): string {
  const lines: string[] = [];
  if (r.metodo) lines.push(`Método: ${r.metodo}`);
  if (r.banco) lines.push(`Banco: ${r.banco}`);
  if (r.referencia) lines.push(`Referencia: ${r.referencia}`);
  if (r.guia) lines.push(`Guía: ${r.guia}`);
  if (r.observaciones && r.observaciones !== "-")
    lines.push(`Observaciones: ${r.observaciones}`);
  return lines.join("\n");
}

function buildCustomerAddress(provincia: string, municipio: string): string {
  const a = [municipio, provincia].filter(Boolean).join(", ");
  return a || "No especificada";
}

function statusFromEntrega(estado: string | null): OrderStatus {
  if (!estado) return "CONFIRMED";
  const e = estado.toLowerCase();
  if (e.includes("entreg")) return "DELIVERED";
  if (e.includes("cancel")) return "CANCELLED";
  return "CONFIRMED";
}

async function ensureCategory(): Promise<string> {
  const existing = await db.category.findUnique({ where: { slug: CATEGORY_SLUG } });
  if (existing) return existing.id;
  if (DRY_RUN) return "(dry-run-category-id)";
  const created = await db.category.create({
    data: {
      slug: CATEGORY_SLUG,
      name: CATEGORY_NAME,
      description: "Productos importados del Excel histórico",
      active: false,
      order: 999,
    },
  });
  return created.id;
}

async function ensureProduct(
  name: string,
  price: number,
  categoryId: string,
  cache: Map<string, { id: string; variantId: string }>
): Promise<{ id: string; variantId: string }> {
  if (cache.has(name)) return cache.get(name)!;

  const baseSlug = slugify(`hist-${name}`) || `hist-${Date.now()}`;
  let slug = baseSlug;
  let suffix = 2;

  // Buscar primero por nombre exacto en la categoría
  const existing = await db.product.findFirst({
    where: { name, categoryId },
    include: { variants: { take: 1 } },
  });
  if (existing && existing.variants[0]) {
    const entry = { id: existing.id, variantId: existing.variants[0].id };
    cache.set(name, entry);
    return entry;
  }

  // Si no existe, asegurar slug único
  while (await db.product.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  if (DRY_RUN) {
    const entry = { id: `(dry)${slug}`, variantId: `(dry-variant)${slug}` };
    cache.set(name, entry);
    return entry;
  }

  const created = await db.product.create({
    data: {
      name,
      slug,
      categoryId,
      price,
      cost: 0,
      active: false,
      featured: false,
      description: "Producto importado del histórico (Excel).",
      variants: {
        create: [
          {
            size: "Único",
            color: "N/A",
            stock: 0,
          },
        ],
      },
    },
    include: { variants: true },
  });
  const entry = { id: created.id, variantId: created.variants[0].id };
  cache.set(name, entry);
  return entry;
}

async function ensureCustomer(
  name: string,
  phone: string,
  provincia: string,
  municipio: string,
  cache: Map<string, string>
): Promise<string> {
  if (cache.has(name)) return cache.get(name)!;

  const existing = await db.customer.findFirst({
    where: { name, phone },
  });
  if (existing) {
    cache.set(name, existing.id);
    return existing.id;
  }

  if (DRY_RUN) {
    const id = `(dry-customer)${name}`;
    cache.set(name, id);
    return id;
  }

  const created = await db.customer.create({
    data: {
      name,
      phone,
      address: buildCustomerAddress(provincia, municipio),
      city: provincia || null,
    },
  });
  cache.set(name, created.id);
  return created.id;
}

async function main() {
  console.log(`🟢 ${DRY_RUN ? "DRY-RUN MODE (no se escribirá nada)" : "MODO REAL: se escribirá en la base de datos"}`);
  console.log(`📄 Leyendo ${FILE}\n`);

  const wb = XLSX.readFile(FILE);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: null }) as ExcelRow[];

  const parsed: ParsedRow[] = [];
  for (const raw of rawRows) {
    const r = parseRow(raw);
    if (r) parsed.push(r);
  }

  console.log(`✔ ${parsed.length} filas válidas para importar\n`);

  // Stats
  const productNames = new Set(parsed.map((r) => r.producto));
  const customerNames = new Set(parsed.map((r) => r.cliente));
  console.log(`  → ${productNames.size} productos únicos`);
  console.log(`  → ${customerNames.size} clientes únicos`);
  const total = parsed.reduce((s, r) => s + r.valor, 0);
  console.log(`  → Total ventas: RD$${total.toLocaleString()}\n`);

  // 1. Categoría
  console.log("📁 Categoría...");
  const categoryId = await ensureCategory();
  console.log(`   id=${categoryId}\n`);

  // 2. Productos (cache)
  console.log("🛍️  Creando productos...");
  const productCache = new Map<string, { id: string; variantId: string }>();
  for (const r of parsed) {
    if (!productCache.has(r.producto)) {
      const p = await ensureProduct(r.producto, r.valor, categoryId, productCache);
      console.log(`   ✓ "${r.producto}" → ${p.id}`);
    }
  }
  console.log();

  // 3. Clientes (cache)
  console.log("👤 Creando clientes...");
  const customerCache = new Map<string, string>();
  for (const r of parsed) {
    if (!customerCache.has(r.cliente)) {
      const cid = await ensureCustomer(
        r.cliente,
        r.telefono,
        r.provincia,
        r.municipio,
        customerCache
      );
      console.log(`   ✓ "${r.cliente}" → ${cid}`);
    }
  }
  console.log();

  // 4. Órdenes + facturas
  console.log("📦 Creando órdenes y facturas...");
  let orderCount = 0;
  let invoiceCount = 0;
  for (const r of parsed) {
    const productInfo = productCache.get(r.producto)!;
    const customerId = customerCache.get(r.cliente)!;
    const status = statusFromEntrega(r.estado);

    if (DRY_RUN) {
      console.log(
        `   ✓ ${r.fecha.toISOString().slice(0, 10)} | ${r.cliente} | ${r.producto} | RD$${r.valor} | ${status}`
      );
      orderCount++;
      invoiceCount++;
      continue;
    }

    await db.$transaction(async (tx) => {
      const notesText = buildOrderNotes(r);
      const order = await tx.order.create({
        data: {
          status,
          channel: "OTHER",
          subtotal: r.valor,
          total: r.valor,
          notes: notesText || null,
          shippingMethod: r.paqueteria || null,
          customerId,
          createdAt: r.fecha,
          confirmedAt: r.fecha,
          deliveredAt: status === "DELIVERED" ? r.fecha : null,
          items: {
            create: [
              {
                productId: productInfo.id,
                variantId: productInfo.variantId,
                productName: r.producto,
                variantLabel: "Único / N/A",
                quantity: 1,
                unitPrice: r.valor,
                unitCost: 0,
              },
            ],
          },
        },
      });
      orderCount++;

      // Factura
      await tx.invoice.create({
        data: {
          orderId: order.id,
          issuedAt: r.fecha,
        },
      });
      invoiceCount++;
    });
  }

  console.log(`\n✅ Resumen:`);
  console.log(`   ${productCache.size} productos`);
  console.log(`   ${customerCache.size} clientes`);
  console.log(`   ${orderCount} órdenes`);
  console.log(`   ${invoiceCount} facturas`);

  if (DRY_RUN) {
    console.log(`\n💡 Esto fue un DRY-RUN. Para escribir en la DB, corre sin --dry-run`);
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error("❌ Error:", e);
    await db.$disconnect();
    process.exit(1);
  });
