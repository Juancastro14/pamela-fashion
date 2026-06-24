import { CartView } from "./cart-view";

export const metadata = { title: "Carrito" };

export default function CarritoPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">Tu carrito</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Revisa tu pedido antes de continuar al checkout.
      </p>

      <div className="mt-8">
        <CartView />
      </div>
    </div>
  );
}
