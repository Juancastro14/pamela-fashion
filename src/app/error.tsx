"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="font-mono text-sm uppercase tracking-widest text-muted-foreground">
        Algo salió mal
      </p>
      <h1 className="font-serif text-4xl font-semibold tracking-tight">
        Tuvimos un problema
      </h1>
      <p className="max-w-md text-muted-foreground">
        No pudimos cargar esta página. Intenta de nuevo o vuelve al inicio.
      </p>
      <div className="mt-2 flex gap-3">
        <Button onClick={() => reset()}>Reintentar</Button>
        <Button asChild variant="outline">
          <Link href="/">Volver al inicio</Link>
        </Button>
      </div>
      {error.digest && (
        <p className="mt-4 font-mono text-xs text-muted-foreground">
          Código: {error.digest}
        </p>
      )}
    </div>
  );
}
