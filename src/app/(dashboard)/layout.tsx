import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { DataWarmup } from "@/components/layout/DataWarmup";
import { TopProgressBar } from "@/components/layout/TopProgressBar";
import { getSessionUser } from "@/lib/auth/session";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <>
      <TopProgressBar />
      <AppShell user={user}>{children}</AppShell>
      {/* Preload API lists only for signed-in users. */}
      <Suspense fallback={null}>
        <DataWarmup />
      </Suspense>
    </>
  );
}
