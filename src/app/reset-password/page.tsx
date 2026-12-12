import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginBrandPanel } from "@/components/auth/LoginBrandPanel";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password | SAMAGNA",
  description: "Set a new password for your SAMAGNA account.",
};

export default function ResetPasswordPage() {
  return (
    <div className="grid min-h-screen bg-cream-50 lg:grid-cols-12">
      <div className="lg:col-span-6 xl:col-span-5 lg:flex">
        <LoginBrandPanel />
      </div>
      <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:py-16 xl:col-span-7">
        <Suspense fallback={<div className="text-sm text-earth-700">Loading...</div>}>
          <ResetPasswordForm />
        </Suspense>
      </main>
    </div>
  );
}
