/**
 * Importa el Excel "Ventas_Unificadas_GioFashionRD.xlsx" al sistema.
 *
 * - Crea (o reusa) categoría "Histórico" (inactiva)
 * - Crea productos en la categoría, con 1 variante "Único/N/A"
 * - Crea clientes con TELÉFONOS REALES limpiados
 * - Crea órdenes con CANAL ALEATORIO entre Facebook/Instagram/TikTok/WhatsApp
 * - Normaliza bancos y paqueterías
 * - Soporta fechas YYYY-MM-DD y DD/MM/YYYY
 * - Genera factura por cada orden
 *
 * Flags:
 *   --dry-run   No escribe nada, solo muestra qué hará
 *   --reset     Antes de importar, borra todo lo asociado a la categoría "Histórico"
 *
 * Ejemplos:
 *   npx tsx scripts/import-ventas-unificadas.ts --dry-run
 *   npx tsx scripts/import-ventas-unificadas.ts --reset --dry-run
 *   npx tsx scripts/import-ventas-unificadas.ts --reset
 */

import "dotenv/config";
import * as XLSX from "xlsx";
import path from "node:path";
import { PrismaClient, type OrderStatus, type SaleChannel } from "@prisma/client";

const db = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");
const RESET = process.argv.includes("--reset");

const FILE = path.resolve(process.cwd(), "Ventas_Unificadas_GioFashionRD.xlsx");
const CATEGORY_SLUG = "historico";
const CATEGORY_NAME = "Histórico";

// Canales para asignar aleatoriamente (uniforme 25% cada uno)
const RANDOM_CHANNELS: SaleChannel[] = [
  "FACEBOOK",
  "INSTAGRAM",
  "TIKTOK",
  "WHATSAPP",
];

// Normalización de bancos (lowercase → forma canónica)
const BANK_NORMALIZE: Record<string, string> = {
  banreservas: "Banreservas",
  popular: "Banco Popular",
  bhd: "BHD",
  scotia: "Scotiabank",
  bdi: "BDI",
};

// Normalización de paqueterías
const PAQ_NORMALIZE: Record<string, string> = {
  "vimenpaq": "Vimenpaq",
  "caribe tours": "Caribe Tours",
  "astrapu": "Astrapu",
  "aptra": "Aptra",
  "delivery de la tienda": "Delivery de la tienda",
  "parada del seibo": "Parada del Seibo",
  "expreso constanza": "Expreso Constanza",
  "tarea bus": "Tarea Bus",
};

type ExcelRow = {
  "Tipo Venta"?: string | null;
  Fecha?: string | number | Date | null;
  Cliente?: string | null;
  "Monto (RD$)"?: string | number | null;
  Método?: string | null;
  Banco?: string | null;
  Producto?: string | null;
  Teléfono?: string | null;
  Ubicación?: string | null;
  Paquetería?: string | null;
  "Estado Entrega"?: string | null;
};

type ParsedRow = {
  tipoVenta: string;
  fecha: Date;
  cliente: string;
  monto: number;
  metodo: string | null;
  banco: string | null;
  producto: string;
  telefono: string;
  ubicacion: string | null;
  paqueteria: string | null;
  estado: string | null;
};

function clean(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s.length > 0 ? s : null;
}

function cleanPhone(raw: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/[()\s]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .trim();
}

function parseFecha(value: unknown): Date | null {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) return value;

  if (typeof value === "number") {
    return new Date(Math.round((value - 25569) * 86400 * 1000));
  }

  if (typeof value === "string") {
    const s = value.trim();
    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) return d;
    }
    // DD/MM/YYYY
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) {
      const [, dd, mm, yyyy] = m;
      const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
      if (!isNaN(d.getTime())) return d;
    }
  }
  return null;
}

function normalizeBank(raw: string | null): string | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return BANK_NORMALIZE[key] ?? raw.trim();
}

function normalizePaq(raw: string | null): string | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return PAQ_NORMALIZE[key] ?? raw.trim();
}

function statusFromEntrega(estado: string | null): OrderStatus {
  if (!estado) return "CONFIRMED";
  const e = estado.toLowerCase();
  if (e.includes("entreg")) return "DELIVERED";
  if (e.includes("cancel")) return "CANCELLED";
  if (e.includes("pend")) return "PENDING";
  return "CONFIRMED";
}

function parseRow(raw: ExcelRow): ParsedRow | null {
  const cliente = clean(raw["Cliente"]);
  const producto = clean(raw["Producto"]);
  const montoRaw = raw["Monto (RD$)"];
  const fecha = parseFecha(raw["Fecha"]);
  const telefono = cleanPhone(clean(raw["Teléfono"]));

  if (!cliente || !producto || !fecha || montoRaw === null) return null;
  const monto = typeof montoRaw === "number" ? montoRaw : Number(String(montoRaw).replace(/[,]/g, ""));
  if (!Number.isFinite(monto) || monto <= 0) return null;

  return {
    tipoVenta: clean(raw["Tipo Venta"]) ?? "Otro",
    fecha,
    cliente,
    monto,
    metodo: clean(raw["Método"]),
    banco: normalizeBank(clean(raw["Banco"])),
    producto,
    telefono: telefono || "sin teléfono",
    ubicacion: clean(raw["Ubicación"]),
    paqueteria: normalizePaq(clean(raw["Paquetería"])),
    estado: clean(raw["Estado Entrega"]),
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
  lines.push(`Tipo: ${r.tipoVenta}`);
  if (r.metodo) lines.push(`Método: ${r.metodo}`);
  if (r.banco) lines.push(`Banco: ${r.banco}`);
  return lines.join("\n");
}

function buildCustomerAddress(ubicacion: string | null): string {
  return ubicacion || "No especificada";
}

// Distribución pseudo-aleatoria deterministicamente reproducible por seed
function pickRandomChannel(seed: number): SaleChannel {
  return RANDOM_CHANNELS[seed % RANDOM_CHANNELS.length];
}

async function resetHistorico() {
  const cat = await db.category.findUnique({ where: { slug: CATEGORY_SLUG } });
  if (!cat) {
    console.log("ℹ️  No hay categoría Histórico previa, nada que borrar.\n");
    return;
  }

  // Productos a borrar (los de la categoría)
  const products = await db.product.findMany({
    where: { categoryId: cat.id },
    select: { id: true },
  });
  const productIds = products.map((p) => p.id);

  if (productIds.length === 0) {
    console.log("ℹ️  La categoría Histórico está vacía.\n");
    return;
  }

  // Órdenes que contienen items de esos productos
  const orderItems = await db.orderItem.findMany({
    where: { productId: { in: productIds } },
    select: { orderId: true },
    distinct: ["orderId"],
  });
  const orderIds = orderItems.map((i) => i.orderId);

  // Clientes de esas órdenes
  const orders = await db.order.findMany({
    where: { id: { in: orderIds } },
    select: { customerId: true },
    distinct: ["customerId"],
  });
  const customerIds = orders.map((o) => o.customerId);

  console.log(`🗑️  Borrado de histórico anterior:`);
  console.log(`   - ${orderIds.length} órdenes (con sus facturas e items por cascade)`);
  console.log(`   - ${productIds.length} productos históricos`);
  console.log(`   - Hasta ${customerIds.length} clientes (solo los que no tengan otras órdenes)`);

  if (DRY_RUN) {
    console.log(`   [DRY-RUN: no se borró nada]\n`);
    return;
  }

  await db.$transaction(async (tx) => {
    // Borrar órdenes (cascade borra facturas e items)
    await tx.order.deleteMany({ where: { id: { in: orderIds } } });
    // Borrar productos
    await tx.product.deleteMany({ where: { id: { in: productIds } } });
    // Borrar clientes que ya no tengan órdenes
    for (const cid of customerIds) {
      const remaining = await tx.order.count({ where: { customerId: cid } });
      if (remaining === 0) {
        await tx.customer.delete({ where: { id: cid } });
      }
    }
  });

  console.log(`   ✔ Listo\n`);
}

async function ensureCategory(): Promise<string> {
  const existing = await db.category.findUnique({ where: { slug: CATEGORY_SLUG } });
  if (existing) return existing.id;
  if (DRY_RUN) return "(dry-category-id)";
  const created = await db.category.create({
    data: {
      slug: CATEGORY_SLUG,
      name: CATEGORY_NAME,
      description: "Productos importados del histórico",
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

  const existing = await db.product.findFirst({
    where: { name, categoryId },
    include: { variants: { take: 1 } },
  });
  if (existing && existing.variants[0]) {
    const entry = { id: existing.id, variantId: existing.variants[0].id };
    cache.set(name, entry);
    return entry;
  }

  while (await db.product.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  if (DRY_RUN) {
    const entry = { id: `(dry)${slug}`, variantId: `(dry-var)${slug}` };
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
      description: "Producto importado del histórico.",
      variants: {
        create: [{ size: "Único", color: "N/A", stock: 0 }],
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
  ubicacion: string | null,
  cache: Map<string, string>
): Promise<string> {
  const key = `${name}|${phone}`;
  if (cache.has(key)) return cache.get(key)!;

  const existing = await db.customer.findFirst({ where: { name, phone } });
  if (existing) {
    cache.set(key, existing.id);
    return existing.id;
  }

  if (DRY_RUN) {
    const id = `(dry-cust)${name}`;
    cache.set(key, id);
    return id;
  }

  const created = await db.customer.create({
    data: {
      name,
      phone,
      address: buildCustomerAddress(ubicacion),
      city: ubicacion,
    },
  });
  cache.set(key, created.id);
  return created.id;
}

async function main() {
  console.log(`🟢 ${DRY_RUN ? "DRY-RUN MODE" : "MODO REAL"}${RESET ? " · CON --reset" : ""}`);
  console.log(`📄 Leyendo ${FILE}\n`);

  if (RESET) {
    await resetHistorico();
  }

  const wb = XLSX.readFile(FILE);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: null }) as ExcelRow[];

  const parsed: ParsedRow[] = [];
  let skipped = 0;
  for (const r of rawRows) {
    const p = parseRow(r);
    if (p) parsed.push(p);
    else skipped++;
  }

  console.log(`✔ ${parsed.length} filas válidas | ${skipped} descartadas\n`);

  const productNames = new Set(parsed.map((r) => r.producto));
  const customerKeys = new Set(parsed.map((r) => `${r.cliente}|${r.telefono}`));
  console.log(`   → ${productNames.size} productos únicos`);
  console.log(`   → ${customerKeys.size} clientes únicos`);
  const total = parsed.reduce((s, r) => s + r.monto, 0);
  console.log(`   → Total: RD$ ${total.toLocaleString()}\n`);

  // Distribución de canales aleatorios
  const channelCount: Record<string, number> = {};
  parsed.forEach((_, i) => {
    const ch = pickRandomChannel(i);
    channelCount[ch] = (channelCount[ch] ?? 0) + 1;
  });
  console.log(`Distribución de canales (aleatoria):`);
  Object.entries(channelCount).forEach(([k, v]) =>
    console.log(`   ${v.toString().padStart(3)} × ${k}`)
  );
  console.log();

  // 1. Categoría
  const categoryId = await ensureCategory();

  // 2. Productos
  console.log("🛍️  Creando productos...");
  const productCache = new Map<string, { id: string; variantId: string }>();
  for (const r of parsed) {
    if (!productCache.has(r.producto)) {
      const p = await ensureProduct(r.producto, r.monto, categoryId, productCache);
      console.log(`   ✓ "${r.producto}" → ${p.id}`);
    }
  }
  console.log();

  // 3. Clientes
  console.log("👤 Creando clientes...");
  const customerCache = new Map<string, string>();
  for (const r of parsed) {
    const key = `${r.cliente}|${r.telefono}`;
    if (!customerCache.has(key)) {
      const cid = await ensureCustomer(r.cliente, r.telefono, r.ubicacion, customerCache);
      console.log(`   ✓ "${r.cliente}" (${r.telefono}) → ${cid}`);
    }
  }
  console.log();

  // 4. Órdenes + facturas
  console.log("📦 Creando órdenes y facturas...");
  let orderCount = 0;
  let invoiceCount = 0;

  for (let i = 0; i < parsed.length; i++) {
    const r = parsed[i];
    const productInfo = productCache.get(r.producto)!;
    const key = `${r.cliente}|${r.telefono}`;
    const customerId = customerCache.get(key)!;
    const status = statusFromEntrega(r.estado);
    const channel = pickRandomChannel(i);

    if (DRY_RUN) {
      console.log(
        `   ✓ ${r.fecha.toISOString().slice(0, 10)} | ${r.cliente.substring(0, 25).padEnd(25)} | ${r.producto.substring(0, 30).padEnd(30)} | ${channel.padEnd(9)} | RD$${r.monto}`
      );
      orderCount++;
      invoiceCount++;
      continue;
    }

    await db.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          status,
          channel,
          subtotal: r.monto,
          total: r.monto,
          notes: buildOrderNotes(r) || null,
          shippingMethod: r.paqueteria,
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
                unitPrice: r.monto,
                unitCost: 0,
              },
            ],
          },
        },
      });
      orderCount++;

      await tx.invoice.create({
        data: { orderId: order.id, issuedAt: r.fecha },
      });
      invoiceCount++;
    });
  }

  console.log(`\n✅ Resumen final:`);
  console.log(`   ${productCache.size} productos`);
  console.log(`   ${customerCache.size} clientes`);
  console.log(`   ${orderCount} órdenes`);
  console.log(`   ${invoiceCount} facturas`);

  if (DRY_RUN) {
    console.log(`\n💡 DRY-RUN. Para escribir, corre sin --dry-run`);
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error("❌ Error:", e);
    await db.$disconnect();
    process.exit(1);
  });
