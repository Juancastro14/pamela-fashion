"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { CldUploadWidget, type CloudinaryUploadWidgetResults } from "next-cloudinary";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { updateBusinessSettings } from "@/lib/actions/business";
import type { BusinessSettings } from "@prisma/client";

const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export function SettingsForm({ initial }: { initial: BusinessSettings }) {
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    name: initial.name,
    rnc: initial.rnc ?? "",
    phone: initial.phone ?? "",
    email: initial.email ?? "",
    address: initial.address ?? "",
    logoUrl: initial.logoUrl ?? "",
    showNameInInvoice: initial.showNameInInvoice,
    instagram: initial.instagram ?? "",
    facebook: initial.facebook ?? "",
    whatsapp: initial.whatsapp ?? "",
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        await updateBusinessSettings(form);
        toast.success("Configuración guardada");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  function field<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleLogoUpload(results: CloudinaryUploadWidgetResults) {
    const info = results.info;
    if (typeof info === "string" || !info) return;
    field("logoUrl", info.secure_url);
    toast.success("Logo cargado — recuerda guardar los cambios");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identidad</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Nombre del negocio</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => field("name", e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rnc">RNC / Cédula</Label>
            <Input
              id="rnc"
              value={form.rnc}
              onChange={(e) => field("rnc", e.target.value)}
              placeholder="Opcional"
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label>Logo</Label>
            <p className="text-xs text-muted-foreground">
              Aparece en el header de la tienda, sidebar del admin y en las facturas. Si no hay logo, se muestra el nombre del negocio.
            </p>
            <div className="flex items-start gap-4">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/30">
                {form.logoUrl ? (
                  <Image
                    src={form.logoUrl}
                    alt="Logo"
                    width={112}
                    height={112}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <ImagePlus className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex flex-col gap-2">
                {uploadPreset ? (
                  <CldUploadWidget
                    uploadPreset={uploadPreset}
                    options={{
                      multiple: false,
                      maxFiles: 1,
                      sources: ["local"],
                      cropping: false,
                    }}
                    onSuccess={handleLogoUpload}
                  >
                    {({ open }) => (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => open()}
                      >
                        <ImagePlus className="h-4 w-4" />
                        {form.logoUrl ? "Cambiar logo" : "Subir logo"}
                      </Button>
                    )}
                  </CldUploadWidget>
                ) : (
                  <p className="text-sm text-destructive">
                    Falta configurar Cloudinary
                  </p>
                )}
                {form.logoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => field("logoUrl", "")}
                  >
                    <X className="h-4 w-4" />
                    Quitar logo
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Recomendado: PNG o SVG con fondo transparente, mínimo 300×300 px.
            </p>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-md border p-3 sm:col-span-2">
            <div className="space-y-0.5">
              <Label htmlFor="showName" className="cursor-pointer">
                Mostrar el nombre del negocio en la factura
              </Label>
              <p className="text-xs text-muted-foreground">
                Si tu logo ya incluye el nombre, desactívalo para no duplicarlo.
              </p>
            </div>
            <Switch
              id="showName"
              checked={form.showNameInInvoice}
              onCheckedChange={(v) => field("showNameInInvoice", v)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contacto</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="phone">Teléfono</Label>
            <Input
              id="phone"
              value={form.phone}
              onChange={(e) => field("phone", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => field("email", e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">Dirección</Label>
            <Textarea
              id="address"
              value={form.address}
              onChange={(e) => field("address", e.target.value)}
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Redes sociales</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="instagram">Instagram</Label>
            <Input
              id="instagram"
              value={form.instagram}
              onChange={(e) => field("instagram", e.target.value)}
              placeholder="@pamelafashion"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="facebook">Facebook</Label>
            <Input
              id="facebook"
              value={form.facebook}
              onChange={(e) => field("facebook", e.target.value)}
              placeholder="facebook.com/pamelafashion"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input
              id="whatsapp"
              value={form.whatsapp}
              onChange={(e) => field("whatsapp", e.target.value)}
              placeholder="809-000-0000"
            />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}
