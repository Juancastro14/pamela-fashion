import Link from "next/link";
import Image from "next/image";
import { formatCurrency } from "@/lib/format";

type Product = {
  id: string;
  name: string;
  slug: string;
  price: number | string | { toString(): string };
  images: { url: string; alt: string | null }[];
  variants: { stock: number }[];
};

export function ProductCard({ product }: { product: Product }) {
  const image = product.images[0];
  const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
  const soldOut = totalStock === 0;

  return (
    <Link
      href={`/producto/${product.slug}`}
      className="group block"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-muted">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt ?? product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            Sin imagen
          </div>
        )}
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 text-sm font-medium">
            Agotado
          </div>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">
          {product.name}
        </h3>
        <p className="text-sm text-muted-foreground">
          {formatCurrency(product.price)}
        </p>
      </div>
    </Link>
  );
}
