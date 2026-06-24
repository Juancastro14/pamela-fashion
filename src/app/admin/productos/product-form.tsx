"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Image from "next/image";
import { CldUploadWidget, type CloudinaryUploadWidgetResults } from "next-cloudinary";
import { Plus, Trash2, ImagePlus, X, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Category } from "@prisma/client";
import { slugify } from "@/lib/schemas";
import { SIZES } from "@/lib/constants";
import { createProduct, updateProduct, deleteProduct } from "@/lib/actions/products";
import type { ProductInput } from "@/lib/schemas";

type ImageItem = { url: string; publicId: string; alt: string };
type VariantItem = {
  id?: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  sku: string;
};

type Props = {
  categories: Category[];
  initial?: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    price: number;
    cost: number;
    categoryId: string;
    active: boolean;
    featured: boolean;
    images: { url: string; publicId: string; alt: string | null }[];
    variants: {
      id: string;
      size: string;
      color: string;
      colorHex: string | null;
      stock: number;
      sku: string | null;
    }[];
  };
};

const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export function ProductForm({ categories, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [deletePending, startDeleteTransition] = useTransition();

  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial?.price.toString() ?? "");
  const [cost, setCost] = useState(initial?.cost.toString() ?? "0");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [images, setImages] = useState<ImageItem[]>(
    initial?.images.map((i) => ({
      url: i.url,
      publicId: i.publicId,
      alt: i.alt ?? "",
    })) ?? []
  );
  const [variants, setVariants] = useState<VariantItem[]>(
    initial?.variants.map((v) => ({
      id: v.id,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex ?? "",
      stock: v.stock,
      sku: v.sku ?? "",
    })) ?? [{ size: "M", color: "", colorHex: "", stock: 0, sku: "" }]
  );

  function handleUpload(results: CloudinaryUploadWidgetResults) {
    const info = results.info;
    if (typeof info === "string" || !info) return;
    setImages((current) => [
      ...current,
      {
        url: info.secure_url,
        publicId: info.public_id,
        alt: name,
      },
    ]);
  }

  function removeImage(publicId: string) {
    setImages((current) => current.filter((i) => i.publicId !== publicId));
  }

  function addVariant() {
    setVariants((current) => [
      ...current,
      { size: "M", color: "", colorHex: "", stock: 0, sku: "" },
    ]);
  }

  function removeVariant(idx: number) {
    setVariants((current) => current.filter((_, i) => i !== idx));
  }

  function updateVariant(idx: number, patch: Partial<VariantItem>) {
    setVariants((current) =>
      current.map((v, i) => (i === idx ? { ...v, ...patch } : v))
    );
  }

  function buildPayload(): ProductInput {
    return {
      name,
      slug: slug || slugify(name),
      description: description || null,
      price: Number(price),
      cost: Number(cost) || 0,
      categoryId,
      active,
      featured,
      images: images.map((i) => ({
        url: i.url,
        publicId: i.publicId,
        alt: i.alt || null,
      })),
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        colorHex: v.colorHex || null,
        stock: Number(v.stock) || 0,
        sku: v.sku || null,
      })),
    };
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (images.length === 0) {
      toast.error("Sube al menos una imagen");
      return;
    }
    if (variants.length === 0) {
      toast.error("Agrega al menos una variante (talla/color)");
      return;
    }

    startTransition(async () => {
      try {
        const payload = buildPayload();
        const res = initial
          ? await updateProduct(initial.id, payload)
          : await createProduct(payload);

        if (res.ok) {
          toast.success(initial ? "Producto actualizado" : "Producto creado");
          router.push("/admin/productos");
          router.refresh();
        } else {
          toast.error(res.error);
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error al guardar");
      }
    });
  }

  function handleDelete() {
    if (!initial) return;
    if (!confirm(`¿Borrar el producto "${initial.name}"?`)) return;
    startDeleteTransition(async () => {
      const res = await deleteProduct(initial.id);
      if (res.ok) {
        toast.success(res.message ?? "Producto borrado");
        router.push("/admin/productos");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Información básica</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!initial) setSlug(slugify(e.target.value));
                  }}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug (URL)</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="vestido-floral-rojo"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Precio (RD$)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cost">Costo (RD$)</Label>
                  <Input
                    id="cost"
                    type="number"
                    step="0.01"
                    min={0}
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Imágenes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((img) => (
                  <div
                    key={img.publicId}
                    className="group relative aspect-square overflow-hidden rounded-md border bg-muted"
                  >
                    <Image
                      src={img.url}
                      alt={img.alt}
                      fill
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(img.publicId)}
                      className="absolute right-2 top-2 rounded-full bg-background/90 p-1 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {uploadPreset ? (
                  <CldUploadWidget
                    uploadPreset={uploadPreset}
                    options={{ multiple: true, maxFiles: 8, sources: ["local", "camera"] }}
                    onSuccess={handleUpload}
                  >
                    {({ open }) => (
                      <button
                        type="button"
                        onClick={() => open()}
                        className="flex aspect-square flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed bg-muted/30 text-muted-foreground hover:bg-muted/60"
                      >
                        <ImagePlus className="h-6 w-6" />
                        <span className="text-xs">Subir imagen</span>
                      </button>
                    )}
                  </CldUploadWidget>
                ) : (
                  <p className="text-sm text-destructive">
                    Falta configurar NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Variantes (talla + color + stock)</CardTitle>
                <Button type="button" size="sm" variant="outline" onClick={addVariant}>
                  <Plus className="h-4 w-4" />
                  Agregar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Talla</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead className="w-24">Hex</TableHead>
                    <TableHead className="w-24">Stock</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variants.map((v, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Select
                          value={v.size}
                          onValueChange={(value) => updateVariant(i, { size: value })}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SIZES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-9"
                          value={v.color}
                          onChange={(e) => updateVariant(i, { color: e.target.value })}
                          placeholder="Rojo"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <input
                            type="color"
                            value={v.colorHex || "#000000"}
                            onChange={(e) => updateVariant(i, { colorHex: e.target.value })}
                            className="h-9 w-9 cursor-pointer rounded border"
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-9"
                          type="number"
                          min={0}
                          value={v.stock}
                          onChange={(e) =>
                            updateVariant(i, { stock: Number(e.target.value) })
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="h-9"
                          value={v.sku}
                          onChange={(e) => updateVariant(i, { sku: e.target.value })}
                          placeholder="opcional"
                        />
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => removeVariant(i)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Visibilidad</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="active" className="cursor-pointer">
                  Activo en la tienda
                </Label>
                <Switch id="active" checked={active} onCheckedChange={setActive} />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="featured" className="cursor-pointer">
                  Destacado en home
                </Label>
                <Switch id="featured" checked={featured} onCheckedChange={setFeatured} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 pt-6">
              <Button type="submit" className="w-full" disabled={pending}>
                <Save className="h-4 w-4" />
                {pending
                  ? "Guardando…"
                  : initial
                    ? "Guardar cambios"
                    : "Crear producto"}
              </Button>
              {initial && (
                <Button
                  type="button"
                  variant="destructive"
                  className="w-full"
                  disabled={deletePending}
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  {deletePending ? "Borrando…" : "Borrar producto"}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
