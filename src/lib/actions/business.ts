"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { businessSettingsSchema, type BusinessSettingsInput } from "@/lib/schemas";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) throw new Error("No autorizado");
}

export async function updateBusinessSettings(input: BusinessSettingsInput) {
  await requireAdmin();
  const data = businessSettingsSchema.parse(input);

  await db.businessSettings.upsert({
    where: { id: "singleton" },
    update: {
      name: data.name,
      rnc: data.rnc || null,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      logoUrl: data.logoUrl || null,
      showNameInInvoice: data.showNameInInvoice,
      instagram: data.instagram || null,
      facebook: data.facebook || null,
      whatsapp: data.whatsapp || null,
    },
    create: {
      id: "singleton",
      name: data.name,
      rnc: data.rnc || null,
      phone: data.phone || null,
      email: data.email || null,
      address: data.address || null,
      logoUrl: data.logoUrl || null,
      showNameInInvoice: data.showNameInInvoice,
      instagram: data.instagram || null,
      facebook: data.facebook || null,
      whatsapp: data.whatsapp || null,
    },
  });

  revalidatePath("/admin/configuracion");
  revalidatePath("/", "layout");
  return { ok: true as const };
}
