import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ProfileSettingsView } from "@/components/dashboard/ProfileSettingsView";
import { getVerifiedAppSession } from "@/lib/auth/profile-sync";

export const metadata: Metadata = {
  title: "Profile & Account Settings | SAMAGNA",
  description:
    "Manage SAMAGNA account preferences and inspect community and role verification status.",
};

async function ProfileGate() {
  const session = await getVerifiedAppSession();
  if (!session) {
    redirect("/login?next=/dashboard/profile");
  }

  return <ProfileSettingsView initialUser={session} />;
}

export default function ProfileSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-cream-50 text-sm text-earth-700">
          Loading verified profile...
        </div>
      }
    >
      <ProfileGate />
    </Suspense>
  );
}
