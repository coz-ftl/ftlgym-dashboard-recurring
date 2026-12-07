import { NavPageHeader } from "@/components/ui/PageHeader";
import { PaymentMethodsView } from "@/features/payment-methods/components/PaymentMethodsView";

export default function PaymentMethodsPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="payment-methods" />
      <PaymentMethodsView />
    </div>
  );
}
