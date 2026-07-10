/**
 * Limpia las órdenes ya importadas:
 *  1. Quita la línea "Importado desde Excel histórico" (con o sin emoji 📦)
 *  2. Si las notas tienen "Paquetería: X", mueve X a Order.shippingMethod
 *     y quita esa línea de las notas.
 *  3. Si el resultado queda vacío, pone notes en null.
 *
 * Uso:
 *   npx tsx scripts/cleanup-imported-notes.ts --dry-run   (preview)
 *   npx tsx scripts/cleanup-imported-notes.ts             (ejecuta)
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");

function cleanNotes(notes: string): { newNotes: string | null; shippingMethod: string | null } {
  let shippingMethod: string | null = null;
  const lines = notes.split(/\r?\n/);

  const filtered: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    // Quitar marca "Importado desde Excel histórico" (con o sin emoji 📦 o caracteres residuales)
    if (/importado desde excel histórico/i.test(trimmed)) continue;
    // Extraer paquetería
    const paqMatch = trimmed.match(/^paquetería:\s*(.+)$/i);
    if (paqMatch) {
      shippingMethod = paqMatch[1].trim();
      continue;
    }
    filtered.push(line);
  }

  // Limpiar líneas vacías al inicio/fin
  while (filtered.length && filtered[0].trim() === "") filtered.shift();
  while (filtered.length && filtered[filtered.length - 1].trim() === "") filtered.pop();

  const newNotes = filtered.length > 0 ? filtered.join("\n") : null;
  return { newNotes, shippingMethod };
}

async function main() {
  console.log(`🟢 ${DRY_RUN ? "DRY-RUN (no escribe nada)" : "MODO REAL"}\n`);

  // Buscar órdenes con la marca o con líneas de Paquetería
  const orders = await db.order.findMany({
    where: {
      notes: { not: null },
    },
    select: {
      id: true,
      orderNumber: true,
      notes: true,
      shippingMethod: true,
    },
  });

  let toUpdate = 0;
  let withShipping = 0;

  for (const order of orders) {
    if (!order.notes) continue;

    const hasMark = /importado desde excel histórico/i.test(order.notes);
    const hasPaq = /^paquetería:\s*/im.test(order.notes);
    if (!hasMark && !hasPaq) continue;

    const { newNotes, shippingMethod } = cleanNotes(order.notes);
    const willSetShipping = shippingMethod && !order.shippingMethod;

    toUpdate++;
    if (willSetShipping) withShipping++;

    console.log(`📦 #${order.orderNumber.toString().padStart(5, "0")}`);
    if (hasMark) console.log(`   - Quitando marca "Importado desde Excel histórico"`);
    if (willSetShipping) console.log(`   - Paquetería → shippingMethod = "${shippingMethod}"`);
    if (newNotes !== order.notes) {
      console.log(`   - Notas:`);
      console.log(`     ANTES: ${JSON.stringify(order.notes)}`);
      console.log(`     AHORA: ${JSON.stringify(newNotes)}`);
    }

    if (!DRY_RUN) {
      await db.order.update({
        where: { id: order.id },
        data: {
          notes: newNotes,
          shippingMethod: willSetShipping ? shippingMethod : order.shippingMethod,
        },
      });
    }
  }

  console.log(`\n✅ Resumen:`);
  console.log(`   ${toUpdate} órdenes actualizadas`);
  console.log(`   ${withShipping} con paquetería movida a shippingMethod`);

  if (DRY_RUN) {
    console.log(`\n💡 Esto fue un DRY-RUN. Para aplicar, corre sin --dry-run`);
  }
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error("❌ Error:", e);
    await db.$disconnect();
    process.exit(1);
  });
