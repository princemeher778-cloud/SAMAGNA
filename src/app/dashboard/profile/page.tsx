import type { Metadata } from "next";
import { ProfileSettingsView } from "@/components/dashboard/ProfileSettingsView";

export const metadata: Metadata = {
  title: "Profile & Account Settings | SAMAGNA",
  description:
    "Manage SAMAGNA account preferences and inspect community and role verification status.",
};

export default function ProfileSettingsPage() {
  return <ProfileSettingsView />;
}
