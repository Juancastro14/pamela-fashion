export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME ?? "Pamela Fashion";

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export const ORDER_STATUS_LABELS = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  DELIVERED: "Entregada",
  CANCELLED: "Cancelada",
} as const;

export const ORDER_STATUS_COLORS = {
  PENDING: "bg-amber-100 text-amber-800 border-amber-200",
  CONFIRMED: "bg-blue-100 text-blue-800 border-blue-200",
  DELIVERED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-800 border-rose-200",
} as const;

export const SALE_CHANNEL_LABELS = {
  WEB: "Web",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  TIKTOK: "TikTok",
  WHATSAPP: "WhatsApp",
  OTHER: "Otro",
} as const;
