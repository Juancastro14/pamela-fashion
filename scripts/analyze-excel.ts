import * as XLSX from "xlsx";
import path from "node:path";

const filePath = path.resolve(
  process.cwd(),
  "Plantilla_Envios_Provincia_GioFashionRD.xlsx"
);

const wb = XLSX.readFile(filePath);
const sheet = wb.Sheets[wb.SheetNames[0]];

type Row = {
  fecha: number | null;
  cliente: string | null;
  metodo: string | null;
  banco: string | null;
  referencia: string | null;
  telefono: string | null;
  provincia: string | null;
  municipio: string | null;
  producto: string | null;
  valor: number | null;
  paqueteria: string | null;
  guia: string | null;
  estado: string | null;
  pagoVerificado: string | null;
  reciboGuardado: string | null;
  observaciones: string | null;
};

const rows = XLSX.utils.sheet_to_json(sheet, { defval: null }) as Row[] | unknown[];

// Filas con al menos cliente y producto y valor
const valid = (rows as Row[]).filter(
  (r) => r["Cliente"] && r["Producto"] && r["Valor Venta (RD$)"]
) as (Row & Record<string, unknown>)[];

// Filas con cliente o producto (al menos uno)
const semiValid = (rows as Row[]).filter(
  (r: Record<string, unknown>) => r["Cliente"] || r["Producto"]
);

console.log(`Total filas en JSON: ${rows.length}`);
console.log(`Filas válidas (cliente + producto + valor): ${valid.length}`);
console.log(`Filas con al menos cliente o producto: ${semiValid.length}`);
console.log();

// Productos únicos
const productosMap = new Map<string, number>();
for (const r of valid) {
  const p = String((r as Record<string, unknown>)["Producto"]).trim();
  productosMap.set(p, (productosMap.get(p) ?? 0) + 1);
}
const productos = Array.from(productosMap.entries()).sort((a, b) => b[1] - a[1]);
console.log(`Productos únicos: ${productos.length}`);
console.log(`Top 20 productos:`);
productos.slice(0, 20).forEach(([name, count]) => {
  console.log(`  ${count.toString().padStart(3)} × ${name}`);
});
console.log();

// Clientes únicos
const clientesMap = new Map<string, number>();
for (const r of valid) {
  const c = String((r as Record<string, unknown>)["Cliente"]).trim();
  clientesMap.set(c, (clientesMap.get(c) ?? 0) + 1);
}
const clientes = Array.from(clientesMap.entries());
console.log(`Clientes únicos: ${clientes.length}`);
console.log(`Top 10 clientes (más compras):`);
clientes
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10)
  .forEach(([name, count]) => {
    console.log(`  ${count.toString().padStart(3)} × ${name}`);
  });
console.log();

// Rango de fechas
const fechas = valid
  .map((r) => (r as Record<string, unknown>)["Fecha Envío"])
  .filter((f): f is number => typeof f === "number");
console.log(`Filas con fecha: ${fechas.length} / ${valid.length}`);
if (fechas.length > 0) {
  const min = Math.min(...fechas);
  const max = Math.max(...fechas);
  console.log(`Rango fechas (Excel serial): ${min} → ${max}`);
  console.log(
    `Rango fechas (real): ${new Date(
      (min - 25569) * 86400 * 1000
    ).toISOString().slice(0, 10)} → ${new Date(
      (max - 25569) * 86400 * 1000
    )
      .toISOString()
      .slice(0, 10)}`
  );
}
console.log();

// Provincias
const provinciasMap = new Map<string, number>();
for (const r of valid) {
  const p = String((r as Record<string, unknown>)["Provincia"] ?? "(sin)").trim();
  provinciasMap.set(p, (provinciasMap.get(p) ?? 0) + 1);
}
console.log(`Provincias únicas: ${provinciasMap.size}`);
console.log(`Top 10 provincias:`);
Array.from(provinciasMap.entries())
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10)
  .forEach(([name, count]) => {
    console.log(`  ${count.toString().padStart(3)} × ${name}`);
  });
console.log();

// Métodos de pago
const metodosMap = new Map<string, number>();
for (const r of valid) {
  const m = String((r as Record<string, unknown>)["Método (Transferencia/Efectivo)"] ?? "(sin)").trim();
  metodosMap.set(m, (metodosMap.get(m) ?? 0) + 1);
}
console.log(`Métodos de pago:`);
Array.from(metodosMap.entries()).forEach(([name, count]) => {
  console.log(`  ${count.toString().padStart(3)} × ${name}`);
});
console.log();

// Estados de entrega
const estadosMap = new Map<string, number>();
for (const r of valid) {
  const e = String((r as Record<string, unknown>)["Estado Entrega"] ?? "(sin)").trim();
  estadosMap.set(e, (estadosMap.get(e) ?? 0) + 1);
}
console.log(`Estados de entrega:`);
Array.from(estadosMap.entries()).forEach(([name, count]) => {
  console.log(`  ${count.toString().padStart(3)} × ${name}`);
});
console.log();

// Cuántos teléfonos válidos (no XXX)
const telefonos = valid.filter((r) => {
  const t = String((r as Record<string, unknown>)["Teléfono"] ?? "");
  return t && !t.includes("XXX") && /\d/.test(t);
});
console.log(`Filas con teléfono real: ${telefonos.length} / ${valid.length}`);
console.log();

// Valores agregados
const totalVentas = valid.reduce(
  (s, r) => s + (Number((r as Record<string, unknown>)["Valor Venta (RD$)"]) || 0),
  0
);
console.log(`Total ventas (RD$): ${totalVentas.toLocaleString()}`);
