import * as XLSX from "xlsx";
import path from "node:path";

const FILE = path.resolve(process.cwd(), "Ventas_Unificadas_GioFashionRD.xlsx");
const wb = XLSX.readFile(FILE);
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { defval: null }) as Record<string, unknown>[];

console.log(`Total filas: ${rows.length}`);

// Validez
const validRows = rows.filter(
  (r) => r["Cliente"] && r["Producto"] && r["Monto (RD$)"]
);
console.log(`Filas válidas (cliente + producto + monto): ${validRows.length}`);

// Tipo Venta
const tiposMap = new Map<string, number>();
for (const r of validRows) {
  const t = String(r["Tipo Venta"] ?? "(sin)").trim();
  tiposMap.set(t, (tiposMap.get(t) ?? 0) + 1);
}
console.log(`\nDistribución por Tipo Venta:`);
Array.from(tiposMap.entries()).forEach(([k, v]) => console.log(`  ${v.toString().padStart(3)} × ${k}`));

// Productos únicos
const productosMap = new Map<string, number>();
for (const r of validRows) {
  const p = String(r["Producto"]).trim();
  productosMap.set(p, (productosMap.get(p) ?? 0) + 1);
}
const productos = Array.from(productosMap.entries()).sort((a, b) => b[1] - a[1]);
console.log(`\nProductos únicos: ${productos.length}`);
console.log(`Top 15 productos:`);
productos.slice(0, 15).forEach(([n, c]) => console.log(`  ${c.toString().padStart(3)} × ${n}`));

// Clientes únicos
const clientesMap = new Map<string, number>();
for (const r of validRows) {
  const c = String(r["Cliente"]).trim();
  clientesMap.set(c, (clientesMap.get(c) ?? 0) + 1);
}
console.log(`\nClientes únicos: ${clientesMap.size}`);
console.log(`Top 5 clientes con más compras:`);
Array.from(clientesMap.entries())
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .forEach(([n, c]) => console.log(`  ${c.toString().padStart(3)} × ${n}`));

// Rango fechas
const fechas: Date[] = [];
for (const r of validRows) {
  const f = r["Fecha"];
  if (typeof f === "number") {
    fechas.push(new Date(Math.round((f - 25569) * 86400 * 1000)));
  } else if (typeof f === "string") {
    const d = new Date(f);
    if (!isNaN(d.getTime())) fechas.push(d);
  } else if (f instanceof Date) {
    fechas.push(f);
  }
}
console.log(`\nFilas con fecha válida: ${fechas.length} / ${validRows.length}`);
if (fechas.length > 0) {
  const sorted = fechas.sort((a, b) => a.getTime() - b.getTime());
  console.log(`Rango: ${sorted[0].toISOString().slice(0, 10)} → ${sorted[sorted.length - 1].toISOString().slice(0, 10)}`);
}

// Teléfonos válidos
let withPhone = 0;
let withFakePhone = 0;
for (const r of validRows) {
  const t = String(r["Teléfono"] ?? "").trim();
  if (t.includes("XXX") || t.includes("xxx")) withFakePhone++;
  else if (/\d/.test(t)) withPhone++;
}
console.log(`\nFilas con teléfono real: ${withPhone} / ${validRows.length}`);
if (withFakePhone) console.log(`Filas con teléfono falso (XXX): ${withFakePhone}`);

// Paqueterías
const paqMap = new Map<string, number>();
for (const r of validRows) {
  const p = String(r["Paquetería"] ?? "(sin)").trim();
  paqMap.set(p, (paqMap.get(p) ?? 0) + 1);
}
console.log(`\nPaqueterías:`);
Array.from(paqMap.entries())
  .sort((a, b) => b[1] - a[1])
  .forEach(([n, c]) => console.log(`  ${c.toString().padStart(3)} × ${n}`));

// Estados
const estadosMap = new Map<string, number>();
for (const r of validRows) {
  const e = String(r["Estado Entrega"] ?? "(sin)").trim();
  estadosMap.set(e, (estadosMap.get(e) ?? 0) + 1);
}
console.log(`\nEstados de entrega:`);
Array.from(estadosMap.entries()).forEach(([n, c]) => console.log(`  ${c.toString().padStart(3)} × ${n}`));

// Bancos
const bancosMap = new Map<string, number>();
for (const r of validRows) {
  const b = String(r["Banco"] ?? "(sin)").trim().toLowerCase();
  bancosMap.set(b, (bancosMap.get(b) ?? 0) + 1);
}
console.log(`\nBancos (normalizados):`);
Array.from(bancosMap.entries())
  .sort((a, b) => b[1] - a[1])
  .forEach(([n, c]) => console.log(`  ${c.toString().padStart(3)} × ${n}`));

// Total $
let totalVentas = 0;
for (const r of validRows) {
  const m = Number(r["Monto (RD$)"]);
  if (!isNaN(m)) totalVentas += m;
}
console.log(`\n💰 Total ventas: RD$ ${totalVentas.toLocaleString()}`);
