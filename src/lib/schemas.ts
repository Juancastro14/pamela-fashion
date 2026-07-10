import { z } from "zod";

const slug = z
  .string()
  .min(1, "Requerido")
  .regex(/^[a-z0-9-]+$/, "Solo minúsculas, números y guiones");

export const categorySchema = z.object({
  name: z.string().min(1, "Requerido"),
  slug,
  description: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable().or(z.literal("")),
  order: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const variantInputSchema = z.object({
  id: z.string().optional(),
  size: z.string().min(1, "Talla requerida"),
  color: z.string().min(1, "Color requerido"),
  colorHex: z.string().optional().nullable(),
  stock: z.coerce.number().int().min(0).default(0),
  sku: z.string().optional().nullable(),
});
export type VariantInput = z.infer<typeof variantInputSchema>;

export const imageInputSchema = z.object({
  url: z.string().url(),
  publicId: z.string().min(1),
  alt: z.string().optional().nullable(),
});
export type ImageInput = z.infer<typeof imageInputSchema>;

export const productSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  slug,
  description: z.string().optional().nullable(),
  price: z.coerce.number().positive("Precio debe ser mayor a 0"),
  cost: z.coerce.number().min(0).default(0),
  categoryId: z.string().min(1, "Categoría requerida"),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
  images: z.array(imageInputSchema).min(1, "Sube al menos una imagen"),
  variants: z.array(variantInputSchema).min(1, "Agrega al menos una variante"),
});
export type ProductInput = z.infer<typeof productSchema>;

// ============================================================
// CHECKOUT / ÓRDENES
// ============================================================

export const customerSchema = z.object({
  name: z.string().min(2, "Nombre requerido"),
  phone: z
    .string()
    .min(8, "Teléfono requerido")
    .regex(/^[0-9+()\-\s]+$/, "Formato inválido"),
  email: z
    .string()
    .email("Email inválido")
    .optional()
    .or(z.literal("")),
  address: z.string().min(5, "Dirección requerida"),
  city: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});
export type CustomerInput = z.infer<typeof customerSchema>;

export const checkoutItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
});

export const checkoutSchema = z.object({
  customer: customerSchema,
  items: z.array(checkoutItemSchema).min(1, "El carrito está vacío"),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const manualSaleSchema = z.object({
  customer: customerSchema,
  items: z.array(checkoutItemSchema).min(1, "Agrega al menos un producto"),
  channel: z.enum(["INSTAGRAM", "FACEBOOK", "TIKTOK", "WHATSAPP", "OTHER"]),
  shippingMethod: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal("")),
});
export type ManualSaleInput = z.infer<typeof manualSaleSchema>;

// ============================================================
// CONFIGURACIÓN DEL NEGOCIO
// ============================================================

export const businessSettingsSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  rnc: z.string().optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  logoUrl: z.string().url().optional().or(z.literal("")).or(z.null()),
  showNameInInvoice: z.boolean().default(true),
  instagram: z.string().optional().or(z.literal("")),
  facebook: z.string().optional().or(z.literal("")),
  whatsapp: z.string().optional().or(z.literal("")),
});
export type BusinessSettingsInput = z.infer<typeof businessSettingsSchema>;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
