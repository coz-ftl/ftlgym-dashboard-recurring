import { PageHeader } from "@/components/ui/PageHeader";
import { subscriptionDetail } from "@/config/navigation";

// Sample subscription ids from the prototype. Listing them keeps the route prerenderable.
export function generateStaticParams() {
  return [{ id: "SUB-AP-000782" }];
}

export default function SubscriptionDetailPage() {
  return <PageHeader title={subscriptionDetail.title} description={subscriptionDetail.description} />;
}
