import { NavPageHeader } from "@/components/ui/PageHeader";
import { PriceProtectionView } from "@/features/price-protection/components/PriceProtectionView";

export default function PriceProtectionPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="price-protection" />
      <PriceProtectionView />
    </div>
  );
}
