import { NavPageHeader } from "@/components/ui/PageHeader";
import { MembershipPlansView } from "@/features/membership-plans/components/MembershipPlansView";

export default function MembershipPlansPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="membership-plans" />
      <MembershipPlansView />
    </div>
  );
}
