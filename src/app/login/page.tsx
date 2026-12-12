import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoAccountsExplorer } from "@/components/auth/DemoAccountsExplorer";
import { LoginBrandPanel } from "@/components/auth/LoginBrandPanel";
import { LoginForm } from "@/components/auth/LoginForm";
import { isDemoPreviewAllowed } from "@/lib/auth/demo-preview";

export const metadata: Metadata = {
  title: "Sign In | SAMAGNA",
  description:
    "Sign in to the SAMAGNA forest produce stewardship and supply-chain platform.",
};

export default function LoginPage() {
  const showDemoExplorer = isDemoPreviewAllowed();

  return (
    <div className="grid min-h-screen bg-cream-50 lg:grid-cols-12">
      <div className="lg:col-span-6 xl:col-span-5 lg:flex">
        <LoginBrandPanel />
      </div>

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:py-16 xl:col-span-7">
        <Suspense fallback={<div className="text-sm text-earth-700">Loading sign in...</div>}>
          <LoginForm />
        </Suspense>
        {showDemoExplorer && <DemoAccountsExplorer />}
      </main>
    </div>
  );
}
