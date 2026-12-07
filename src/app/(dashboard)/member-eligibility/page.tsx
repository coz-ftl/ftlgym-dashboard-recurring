import { NavPageHeader } from "@/components/ui/PageHeader";
import { MemberEligibilityView } from "@/features/member-eligibility/components/MemberEligibilityView";

export default function MemberEligibilityPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="member-eligibility" />
      <MemberEligibilityView />
    </div>
  );
}
