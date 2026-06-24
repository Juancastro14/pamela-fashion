# Pamela Fashion

Tienda online + backoffice para Pamela Fashion (República Dominicana).

- **Frontend público:** catálogo, detalle de producto, carrito, checkout sin pagos online.
- **Backoffice:** productos, categorías, órdenes, clientes, ventas manuales (IG/FB/WhatsApp), facturas PDF, contabilidad, configuración.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind v4
- PostgreSQL (Neon) + Prisma 6
- NextAuth v5 (credenciales email/password)
- Cloudinary (imágenes de productos)
- `@react-pdf/renderer` (facturas)
- Recharts (gráficas)
- shadcn/ui

## Desarrollo local

```powershell
# 1. Instalar dependencias
npm install

# 2. Copia el archivo de ejemplo y llena las variables
cp .env.example .env

# 3. Empuja el schema a tu base de datos
npm run db:push

# 4. Crea el admin inicial y categorías demo
npm run db:seed

# 5. Levanta el servidor
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

**Credenciales iniciales del admin** (configurables vía `.env`):
- Email: `admin@pamelafashion.com`
- Contraseña: `cambiar123` ⚠️ cámbiala desde `/admin/configuracion` después de entrar.

## Variables de entorno requeridas

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | Connection string de Neon (PostgreSQL) |
| `AUTH_SECRET` | Secret para NextAuth — genera con `openssl rand -base64 32` |
| `AUTH_URL` | URL base de la app (`http://localhost:3000` en dev, dominio en producción) |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloud name de Cloudinary |
| `CLOUDINARY_API_KEY` | API key de Cloudinary |
| `CLOUDINARY_API_SECRET` | API secret de Cloudinary |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Nombre del **upload preset unsigned** creado en Cloudinary |
| `NEXT_PUBLIC_STORE_NAME` | Nombre de la tienda (opcional, default "Pamela Fashion") |
| `NEXT_PUBLIC_STORE_CURRENCY` | Moneda (default `DOP`) |
| `NEXT_PUBLIC_STORE_LOCALE` | Locale (default `es-DO`) |
| `SEED_ADMIN_EMAIL` | Email del admin a crear con el seed |
| `SEED_ADMIN_PASSWORD` | Contraseña inicial del admin |
| `SEED_ADMIN_NAME` | Nombre del admin |

## Deploy a Vercel

### 1. Sube el código a GitHub

```powershell
git init
git add -A
git commit -m "Pamela Fashion v1"
git branch -M main
git remote add origin git@github.com:TU-USUARIO/pamela-fashion.git
git push -u origin main
```

### 2. Crea el proyecto en Vercel

1. Entra a [vercel.com/new](https://vercel.com/new) e importa el repo.
2. **Framework Preset:** Next.js (autodetectado).
3. **Build Command:** ya configurado en `package.json` (`prisma generate && next build`).
4. **Environment Variables:** pega TODAS las del `.env`. Importante:
   - `AUTH_URL` = tu dominio de producción (ej. `https://pamela-fashion.vercel.app` o tu dominio custom)
   - El resto igual que en local.
5. **Deploy**. La primera vez la build tarda unos minutos.

### 3. Después del primer deploy

- Si Vercel te asignó un dominio `*.vercel.app`, actualiza `AUTH_URL` con ese dominio exacto y vuelve a hacer redeploy (necesario para que NextAuth funcione).
- Conecta un dominio custom desde **Settings → Domains** en el dashboard de Vercel.
- En **Cloudinary**, deja el upload preset como `Unsigned` (sin restricción de dominio para empezar).

### 4. Base de datos en producción

Usamos la misma base de datos de Neon que ya tienes. Si quieres separar dev/prod:

1. Crea una **branch** en Neon para producción.
2. Copia su connection string en la variable `DATABASE_URL` de Vercel.
3. Corre `npx prisma db push` apuntando a esa URL (o desde tu máquina cambiando temporalmente el `.env`).
4. Corre `npm run db:seed` con la URL de producción para crear el admin.

## Comandos útiles

```powershell
npm run dev           # servidor de desarrollo
npm run build         # build de producción
npm run start         # arrancar el build
npm run db:push       # sincronizar schema con la DB
npm run db:migrate    # crear migración formal
npm run db:seed       # crear admin + categorías
npm run db:studio     # Prisma Studio (UI de DB)
npm run lint          # linter
```

## Notas operativas

- **Stock**: se descuenta atómicamente al crear una orden. Si la orden se cancela, el stock vuelve. Si se reactiva una cancelada, se revalida el stock.
- **Facturas**: se generan automáticamente al confirmar una orden web o al registrar una venta manual. Idempotente.
- **No se procesan pagos online** — el cliente solo deja sus datos. La hermana se contacta por WhatsApp para coordinar pago y entrega.
- **Cloudinary upload preset** debe ser `Unsigned` y aceptar `jpg, jpeg, png, webp` con max ~5MB por imagen.
