"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subMonths,
  subDays,
  format,
} from "date-fns";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function fmt(d: Date) {
  return format(d, "yyyy-MM-dd");
}

const PRESETS = {
  today: () => {
    const t = new Date();
    return { from: t, to: t };
  },
  last7: () => {
    const t = new Date();
    return { from: subDays(t, 6), to: t };
  },
  thisMonth: () => {
    const t = new Date();
    return { from: startOfMonth(t), to: endOfMonth(t) };
  },
  lastMonth: () => {
    const lm = subMonths(new Date(), 1);
    return { from: startOfMonth(lm), to: endOfMonth(lm) };
  },
  thisYear: () => {
    const t = new Date();
    return { from: startOfYear(t), to: endOfYear(t) };
  },
  last12: () => {
    const t = new Date();
    return { from: subMonths(t, 11), to: t };
  },
};

const PRESET_LABELS: Record<keyof typeof PRESETS, string> = {
  today: "Hoy",
  last7: "Últimos 7 días",
  thisMonth: "Este mes",
  lastMonth: "Mes pasado",
  thisYear: "Este año",
  last12: "Últimos 12 meses",
};

export function DateRangePicker({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const [localFrom, setLocalFrom] = useState(from);
  const [localTo, setLocalTo] = useState(to);

  function apply(f: string, t: string) {
    router.push(`/admin/contabilidad?from=${f}&to=${t}`);
  }

  function pickPreset(key: keyof typeof PRESETS) {
    const range = PRESETS[key]();
    const f = fmt(range.from);
    const t = fmt(range.to);
    setLocalFrom(f);
    setLocalTo(t);
    apply(f, t);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select onValueChange={(v) => pickPreset(v as keyof typeof PRESETS)}>
        <SelectTrigger className="w-44">
          <Calendar className="h-4 w-4" />
          <SelectValue placeholder="Rangos rápidos" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(PRESET_LABELS).map(([k, label]) => (
            <SelectItem key={k} value={k}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        type="date"
        value={localFrom}
        onChange={(e) => setLocalFrom(e.target.value)}
        className="w-40"
      />
      <span className="text-sm text-muted-foreground">→</span>
      <Input
        type="date"
        value={localTo}
        onChange={(e) => setLocalTo(e.target.value)}
        className="w-40"
      />
      <Button onClick={() => apply(localFrom, localTo)} variant="outline">
        Aplicar
      </Button>
    </div>
  );
}
