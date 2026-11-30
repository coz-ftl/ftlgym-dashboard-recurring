import Link from "next/link";

export default function SubscriptionNotFound() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-white px-5 py-8 text-center">
      <h1 className="m-0 text-xl font-bold">Subscription not found</h1>
      <p className="m-0 text-sm text-slate">
        There is no subscription with this ID. It may have been removed, or the link may be wrong.
      </p>
      <Link href="/subscriptions" className="mt-2 text-sm font-semibold text-blue-600 hover:underline">
        Back to Subscriptions
      </Link>
    </div>
  );
}
