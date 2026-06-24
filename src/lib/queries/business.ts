import { db } from "@/lib/db";

export async function getBusinessSettings() {
  const settings = await db.businessSettings.findUnique({
    where: { id: "singleton" },
  });
  if (settings) return settings;
  return db.businessSettings.create({
    data: { id: "singleton", name: "Pamela Fashion" },
  });
}
