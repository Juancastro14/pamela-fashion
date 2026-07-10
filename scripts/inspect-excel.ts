import * as XLSX from "xlsx";
import path from "node:path";

const filePath = path.resolve(
  process.cwd(),
  "Plantilla_Envios_Provincia_GioFashionRD.xlsx"
);

const wb = XLSX.readFile(filePath);

console.log("=== HOJAS ===");
console.log(wb.SheetNames);
console.log();

for (const sheetName of wb.SheetNames) {
  console.log(`\n=== HOJA: "${sheetName}" ===`);
  const sheet = wb.Sheets[sheetName];
  const range = sheet["!ref"];
  console.log(`Rango: ${range}`);

  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null }) as unknown[][];
  console.log(`Total filas: ${rows.length}`);
  console.log();
  console.log(`Primeras 15 filas:`);
  rows.slice(0, 15).forEach((row, i) => {
    console.log(`  [${i}]`, JSON.stringify(row));
  });

  if (rows.length > 15) {
    console.log(`  ...`);
    console.log(`  [${rows.length - 1}]`, JSON.stringify(rows[rows.length - 1]));
  }
}
