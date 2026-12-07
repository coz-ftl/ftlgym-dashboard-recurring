import { NavPageHeader } from "@/components/ui/PageHeader";
import { CancellationRulesView } from "@/features/cancellation-rules/components/CancellationRulesView";

export default function CancellationRulesPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="cancellation-rules" />
      <CancellationRulesView />
    </div>
  );
}
