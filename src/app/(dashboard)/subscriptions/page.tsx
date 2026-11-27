import { NavPageHeader } from "@/components/ui/PageHeader";

export default function SubscriptionsPage() {
  return <>
    <NavPageHeader id="subscriptions" />
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Subscription Details</h2>
        <p className="text-sm text-slate">
          This is the subscription details page.
        </p>
      </div>
    </div>
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Subscription Details</h2>
        <p className="text-sm text-slate">
          This is the subscription details page.
        </p>
      </div>
    </div>
  </>
}
