const CURRENCY = process.env.NEXT_PUBLIC_STORE_CURRENCY ?? "DOP";
const LOCALE = process.env.NEXT_PUBLIC_STORE_LOCALE ?? "es-DO";

const currencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatCurrency(value: number | string | { toString(): string }) {
  const num = typeof value === "number" ? value : Number(value.toString());
  return currencyFormatter.format(isNaN(num) ? 0 : num);
}

export function formatDate(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  return dateFormatter.format(date);
}

export function formatDateTime(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  return dateTimeFormatter.format(date);
}

export function formatOrderNumber(n: number) {
  return `#${n.toString().padStart(5, "0")}`;
}

export function formatInvoiceNumber(n: number) {
  return `F-${n.toString().padStart(6, "0")}`;
}
