import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { getVerifiedAppSession } from "@/lib/auth/profile-sync";

export const metadata: Metadata = {
  title: "Onboarding & Role Verification | SAMAGNA",
  description:
    "Select your community and submit a role verification request for SAMAGNA.",
};

async function OnboardingGate() {
  const session = await getVerifiedAppSession();
  if (!session) {
    redirect("/login?next=/onboarding");
  }

  return <OnboardingFlow userEmail={session.email} userName={session.fullName} />;
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-cream-50 text-sm text-earth-700">
          Loading onboarding workspace...
        </div>
      }
    >
      <OnboardingGate />
    </Suspense>
  );
}
