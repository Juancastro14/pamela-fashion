import { getBusinessSettings } from "@/lib/queries/business";

type Props = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = {
  sm: { h: 28, text: "font-serif text-base font-semibold" },
  md: { h: 40, text: "font-serif text-xl font-semibold" },
  lg: { h: 48, text: "font-serif text-2xl font-semibold" },
};

/**
 * Logo del negocio. Si hay `logoUrl` en BusinessSettings se muestra; si no,
 * fallback al nombre del negocio en font serif.
 *
 * Usa <img> nativo en lugar de next/image porque es muy pequeño y viene
 * desde Cloudinary (ya es CDN).
 */
export async function BrandLogo({ size = "md", className }: Props) {
  const settings = await getBusinessSettings();
  const { h, text } = sizeMap[size];

  if (settings.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={settings.logoUrl}
        alt={settings.name}
        style={{ height: h, width: "auto", maxWidth: h * 5 }}
        className={`object-contain ${className ?? ""}`}
      />
    );
  }

  return <span className={`${text} ${className ?? ""}`}>{settings.name}</span>;
}
