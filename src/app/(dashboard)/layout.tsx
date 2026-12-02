import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { DataWarmup } from "@/components/layout/DataWarmup";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppShell>{children}</AppShell>
      {/* Preload the API lists in the background; moves behind login later (see DataWarmup). */}
      <Suspense fallback={null}>
        <DataWarmup />
      </Suspense>
    </>
  );
}
