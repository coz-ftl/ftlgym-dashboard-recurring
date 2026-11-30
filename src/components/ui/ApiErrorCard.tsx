import { RecurringApiError } from "@/lib/recurringApi";

/** Red box shown when the API call fails. Works for any error; API errors add a hint on how to fix them. */
export function ApiErrorCard({ title, error }: { title: string; error: unknown }) {
  const message = error instanceof RecurringApiError ? error.message : "Something went wrong while loading.";
  const hint = error instanceof RecurringApiError ? error.hint : undefined;
  return (
    <div role="alert" className="flex flex-col gap-1 rounded-xl border border-danger/30 bg-danger-bg px-5 py-4">
      <h2 className="m-0 text-base font-bold text-danger">{title}</h2>
      <p className="m-0 text-sm text-ink">{message}</p>
      {hint && <p className="m-0 text-[13px] text-slate">{hint}</p>}
    </div>
  );
}
