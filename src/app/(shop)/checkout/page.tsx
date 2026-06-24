import { CheckoutForm } from "./checkout-form";

export const metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        Finalizar pedido
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Déjanos tus datos y te contactamos para coordinar pago y entrega.
      </p>

      <div className="mt-8">
        <CheckoutForm />
      </div>
    </div>
  );
}
