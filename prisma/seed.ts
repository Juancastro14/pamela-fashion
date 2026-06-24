import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@pamelafashion.com";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "cambiar123";
  const name = process.env.SEED_ADMIN_NAME ?? "Pamela";

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await db.user.upsert({
    where: { email },
    update: { name, passwordHash, role: "ADMIN" },
    create: { email, name, passwordHash, role: "ADMIN" },
  });
  console.log(`✔ Usuario admin: ${admin.email}`);

  const categories = [
    { name: "Vestidos", slug: "vestidos", order: 1 },
    { name: "Blusas", slug: "blusas", order: 2 },
    { name: "Pantalones", slug: "pantalones", order: 3 },
    { name: "Faldas", slug: "faldas", order: 4 },
    { name: "Accesorios", slug: "accesorios", order: 5 },
  ];

  for (const c of categories) {
    await db.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
  }
  console.log(`✔ ${categories.length} categorías creadas`);

  await db.businessSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      name: "Pamela Fashion",
    },
  });
  console.log("✔ Configuración del negocio inicializada");
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
