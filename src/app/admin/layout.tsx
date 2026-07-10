import Link from "next/link";
import { auth, signOut } from "@/auth";
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Users,
  PlusCircle,
  FileText,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { BrandLogo } from "@/components/brand-logo";

const nav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/ordenes", label: "Órdenes", icon: ShoppingCart },
  { href: "/admin/productos", label: "Productos", icon: Package },
  { href: "/admin/categorias", label: "Categorías", icon: Tags },
  { href: "/admin/clientes", label: "Clientes", icon: Users },
  { href: "/admin/ventas-manuales", label: "Ventas manuales", icon: PlusCircle },
  { href: "/admin/facturas", label: "Facturas", icon: FileText },
  { href: "/admin/contabilidad", label: "Contabilidad", icon: BarChart3 },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) return <>{children}</>;

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-64 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
        <div className="border-b px-6 py-5">
          <Link href="/admin" className="flex items-center">
            <BrandLogo size="sm" />
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">Backoffice</p>
        </div>
        <nav className="flex-1 space-y-0.5 px-3 py-4">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t px-3 py-4">
          <div className="px-3 pb-2 text-sm">
            <p className="font-medium">{session.user.name}</p>
            <p className="text-xs text-muted-foreground">{session.user.email}</p>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin/login" });
            }}
          >
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
          <div className="flex items-center gap-2">
            <AdminMobileNav
              items={nav.map(({ href, label }) => ({ href, label }))}
              user={{ name: session.user.name, email: session.user.email }}
            />
            <Link href="/admin" className="flex items-center">
              <BrandLogo size="sm" />
            </Link>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin/login" });
            }}
          >
            <button
              type="submit"
              aria-label="Cerrar sesión"
              className="rounded-md p-2 hover:bg-accent"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </header>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
