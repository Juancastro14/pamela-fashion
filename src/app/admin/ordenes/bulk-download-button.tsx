"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function BulkDownloadInvoicesButton({ count }: { count: number }) {
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (count === 0) {
      toast.error("No hay facturas para descargar");
      return;
    }

    setPending(true);
    const t = toast.loading(`Generando ${count} factura${count !== 1 ? "s" : ""}…`, {
      description: "Esto puede tardar unos segundos.",
    });

    try {
      const res = await fetch("/api/facturas/descargar-todas");
      if (!res.ok) {
        throw new Error(`Error ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="?([^"]+)"?/i);
      link.download = match?.[1] ?? `facturas-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast.success("Descarga lista", { id: t });
    } catch (err) {
      toast.error("No se pudo generar el ZIP", {
        id: t,
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      disabled={pending || count === 0}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
      {pending
        ? "Generando…"
        : `Descargar ${count > 0 ? `(${count}) ` : ""}facturas`}
    </Button>
  );
}
