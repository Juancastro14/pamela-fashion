import * as XLSX from "xlsx";
import path from "node:path";

const FILE = path.resolve(process.cwd(), "Ventas_Unificadas_GioFashionRD.xlsx");
const wb = XLSX.readFile(FILE);
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { defval: null }) as Record<string, unknown>[];

rows.forEach((r, i) => {
  const f = r["Fecha"];
  let parsed = "INVÁLIDO";
  if (typeof f === "number") {
    parsed = new Date(Math.round((f - 25569) * 86400 * 1000)).toISOString().slice(0, 10);
  } else if (typeof f === "string") {
    const d = new Date(f);
    if (!isNaN(d.getTime())) parsed = d.toISOString().slice(0, 10);
  } else if (f instanceof Date) {
    parsed = f.toISOString().slice(0, 10);
  }
  if (parsed === "INVÁLIDO") {
    console.log(`Fila ${i + 2}: Fecha=${JSON.stringify(f)} (tipo: ${typeof f}) | Cliente=${r["Cliente"]} | Producto=${r["Producto"]}`);
  }
});
