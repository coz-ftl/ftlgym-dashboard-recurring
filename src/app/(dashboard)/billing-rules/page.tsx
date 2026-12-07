import { NavPageHeader } from "@/components/ui/PageHeader";
import { BillingRulesView } from "@/features/billing/components/BillingRulesView";

export default function BillingRulesPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="billing-rules" />
      <BillingRulesView />
    </div>
  );
}
