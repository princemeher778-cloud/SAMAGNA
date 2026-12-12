import type { Metadata } from "next";
import { LoginBrandPanel } from "@/components/auth/LoginBrandPanel";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Register | SAMAGNA",
  description:
    "Register for SAMAGNA and complete community and role verification onboarding.",
};

export default function RegisterPage() {
  return (
    <div className="grid min-h-screen bg-cream-50 lg:grid-cols-12">
      <div className="lg:col-span-6 xl:col-span-5 lg:flex">
        <LoginBrandPanel />
      </div>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:py-16 xl:col-span-7">
        <RegisterForm />
      </main>
    </div>
  );
}
