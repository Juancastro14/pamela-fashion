import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "./login-form";

export const metadata = {
  title: "Iniciar sesión",
};

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/admin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            Pamela Fashion
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Backoffice — iniciar sesión
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
