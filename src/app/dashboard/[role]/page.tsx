import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProtectedDashboardGuard } from "@/components/auth/ProtectedDashboardGuard";
import { RoleDashboardWorkspace } from "@/components/dashboard/RoleDashboardWorkspace";
import { getRoleBySlug, ROLE_DEFINITIONS } from "@/data/roles";

export function generateStaticParams() {
  return Object.values(ROLE_DEFINITIONS).map((roleDef) => ({
    role: roleDef.slug,
  }));
}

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

export default async function RoleDashboardPage({
  params,
}: RoleDashboardPageProps) {
  const { role } = await params;
  const roleDef = getRoleBySlug(role);

  if (!roleDef) {
    notFound();
  }

  return (
    <ProtectedDashboardGuard expectedRole={roleDef.role}>
      <RoleDashboardWorkspace role={roleDef.role} />
    </ProtectedDashboardGuard>
  );
}
