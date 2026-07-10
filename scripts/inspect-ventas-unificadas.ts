import * as XLSX from "xlsx";
import path from "node:path";

const FILE = path.resolve(process.cwd(), "Ventas_Unificadas_GioFashionRD.xlsx");

const wb = XLSX.readFile(FILE);

console.log("=== HOJAS ===");
console.log(wb.SheetNames);
console.log();

for (const sheetName of wb.SheetNames) {
  console.log(`\n=== HOJA: "${sheetName}" ===`);
  const sheet = wb.Sheets[sheetName];
  console.log(`Rango: ${sheet["!ref"]}`);

  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null }) as unknown[][];
  console.log(`Total filas (incluyendo header): ${rows.length}`);

  console.log(`\nHeaders (fila 1):`);
  console.log(rows[0]);

  console.log(`\nPrimeras 8 filas de datos:`);
  rows.slice(1, 9).forEach((row, i) => {
    console.log(`  [${i + 2}]`, JSON.stringify(row));
  });

  if (rows.length > 10) {
    console.log(`  ...`);
    console.log(`  [${rows.length}]`, JSON.stringify(rows[rows.length - 1]));
  }
}
