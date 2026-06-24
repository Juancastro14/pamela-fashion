import { getBusinessSettings } from "@/lib/queries/business";
import { SettingsForm } from "./settings-form";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Configuración" };

export default async function ConfiguracionPage() {
  const settings = await getBusinessSettings();

  return (
    <div className="p-4 md:p-8">
      <h1 className="font-serif text-3xl font-semibold tracking-tight">
        Configuración
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Datos del negocio y tu cuenta.
      </p>

      <div className="mt-8 max-w-3xl space-y-8">
        <SettingsForm initial={settings} />
        <PasswordForm />
      </div>
    </div>
  );
}
