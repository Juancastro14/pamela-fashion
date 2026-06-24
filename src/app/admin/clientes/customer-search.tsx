"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export function CustomerSearch({ defaultValue }: { defaultValue: string }) {
  const router = useRouter();
  const params = useSearchParams();

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = new URLSearchParams(params);
    if (e.target.value) next.set("q", e.target.value);
    else next.delete("q");
    router.replace(`/admin/clientes?${next.toString()}`);
  }

  return (
    <div className="relative max-w-md">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        defaultValue={defaultValue}
        onChange={onChange}
        placeholder="Buscar por nombre, teléfono o email…"
        className="pl-10"
      />
    </div>
  );
}
