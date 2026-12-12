import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ProtectedDashboardGuard } from "@/components/auth/ProtectedDashboardGuard";
import { RoleDashboardWorkspace } from "@/components/dashboard/RoleDashboardWorkspace";
import { getRoleBySlug } from "@/data/roles";
import {
  DEMO_PREVIEW_COOKIE,
  isDemoPreviewAllowed,
} from "@/lib/auth/demo-preview";
import { getVerifiedAppSession } from "@/lib/auth/profile-sync";
import { isDbRoleAuthorizedForUiRole } from "@/lib/auth/roles";

interface RoleDashboardPageProps {
  params: Promise<{ role: string }>;
}

export async function generateMetadata({
  params,
}: RoleDashboardPageProps): Promise<Metadata> {
  const { role } = await params;
  const roleDef = getRoleBySlug(role);
  if (!roleDef) {
    return { title: "Dashboard | SAMAGNA" };
  }
  return {
    title: `${roleDef.title} Dashboard | SAMAGNA`,
    description: roleDef.description,
  };
}

async function RoleDashboardGate({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  const roleDef = getRoleBySlug(role);
  if (!roleDef) {
    notFound();
  }

  const session = await getVerifiedAppSession();
  if (!session) {
    if (isDemoPreviewAllowed()) {
      const cookieStore = await cookies();
      const demoRole = cookieStore.get(DEMO_PREVIEW_COOKIE)?.value;
      if (demoRole === roleDef.role) {
        return <RoleDashboardWorkspace role={roleDef.role} />;
      }
    }
    redirect(`/login?next=${encodeURIComponent(`/dashboard/${role}`)}`);
  }

  const isAuthorized = isDbRoleAuthorizedForUiRole(
    session.dbRoleCode,
    roleDef.role,
  );

  if (!isAuthorized) {
    return (
      <ProtectedDashboardGuard
        expectedRole={roleDef.role}
        verifiedSession={session}
      />
    );
  }

  return <RoleDashboardWorkspace role={roleDef.role} />;
}

export default function RoleDashboardPage({
  params,
}: RoleDashboardPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-cream-50 text-sm text-earth-700">
          Verifying session and role access...
        </div>
      }
    >
      <RoleDashboardGate params={params} />
    </Suspense>
  );
}
