import { NavPageHeader } from "@/components/ui/PageHeader";
import { DashboardOverview } from "@/features/dashboard/components/DashboardOverview";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="dashboard" />
      <DashboardOverview />
    </div>
  );
}
