import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";

export const metadata: Metadata = {
  title: "First-Time Onboarding | SAMAGNA",
  description:
    "Select your SAMAGNA community, request a role, and view verification status.",
};

export default function OnboardingPage() {
  return <OnboardingFlow />;
}
