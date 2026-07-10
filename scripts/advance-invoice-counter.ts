/**
 * Avanza el contador (sequence) de Invoice.invoiceNumber para que la próxima
 * factura tenga el número deseado.
 *
 * No toca las facturas existentes — solo el contador.
 *
 * Uso:
 *   npx tsx scripts/advance-invoice-counter.ts [próximo-número]
 *
 * Ejemplos:
 *   npx tsx scripts/advance-invoice-counter.ts 131
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const targetArg = process.argv[2];
  const TARGET_NEXT = targetArg ? Number(targetArg) : 131;

  if (!Number.isFinite(TARGET_NEXT) || TARGET_NEXT < 1) {
    console.error("❌ Número inválido");
    process.exit(1);
  }

  const max = await db.invoice.aggregate({ _max: { invoiceNumber: true } });
  const current = max._max.invoiceNumber ?? 0;

  console.log(`📊 Factura más alta actual: F-${String(current).padStart(6, "0")}`);
  console.log(`🎯 Próxima factura deseada: F-${String(TARGET_NEXT).padStart(6, "0")}`);

  if (current >= TARGET_NEXT) {
    console.error(
      `❌ Ya existe una factura F-${String(current).padStart(6, "0")}. No se puede poner el contador en ${TARGET_NEXT} (rompería la unicidad).`
    );
    process.exit(1);
  }

  const seqResult = await db.$queryRawUnsafe<{ seq: string | null }[]>(
    `SELECT pg_get_serial_sequence('"Invoice"', 'invoiceNumber') AS seq`
  );
  const seqName = seqResult[0]?.seq;
  if (!seqName) {
    console.error("❌ No se encontró la sequence de Invoice.invoiceNumber");
    process.exit(1);
  }
  console.log(`🔧 Sequence: ${seqName}`);

  // setval(seq, N, true) → próximo nextval() devuelve N + 1
  await db.$executeRawUnsafe(
    `SELECT setval('${seqName}', ${TARGET_NEXT - 1}, true)`
  );

  console.log(
    `\n✅ Contador avanzado. La próxima factura creada será F-${String(TARGET_NEXT).padStart(6, "0")}`
  );
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error("❌ Error:", e);
    await db.$disconnect();
    process.exit(1);
  });
