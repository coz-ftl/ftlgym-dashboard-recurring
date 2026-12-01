import { NavPageHeader } from "@/components/ui/PageHeader";
import { RecoveryRulesView } from "@/features/recovery/components/rules/RecoveryRulesView";

export default function RecoveryRulesPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="recovery-rules" />
      <RecoveryRulesView />
    </div>
  );
}
