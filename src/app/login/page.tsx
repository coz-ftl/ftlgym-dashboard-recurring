import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { getSessionUser } from "@/lib/auth/session";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-canvas px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 10% -10%, rgba(31,75,192,0.18), transparent 55%), radial-gradient(ellipse 60% 40% at 100% 0%, rgba(11,31,68,0.12), transparent 50%), linear-gradient(180deg, #eef2f8 0%, #f6f7f9 45%, #f6f7f9 100%)",
        }}
      />

      <div className="relative w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-xl bg-navy-900 text-base font-extrabold text-white shadow-sm">
            EH
          </span>
          <p className="m-0 text-[11px] font-semibold tracking-[0.08em] text-slate uppercase">Epic Horizon</p>
          <h1 className="m-0 mt-2 text-[28px] leading-9 font-extrabold tracking-tight text-navy-900">
            Monthly AutoPay
          </h1>
          <p className="m-0 mt-2 max-w-[320px] text-sm leading-5 text-slate">
            Sign in with your FTL Horizon account to open the recurring membership back office.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white px-6 py-7 shadow-[0_18px_40px_-28px_rgba(11,31,68,0.45)]">
          <h2 className="m-0 text-base font-bold text-heading">Sign in</h2>
          <p className="m-0 mt-1 mb-5 text-[13px] text-slate">Use your work email and password.</p>
          <Suspense fallback={<p className="m-0 text-sm text-slate">Loading…</p>}>
            <LoginForm />
          </Suspense>
        </div>

        <p className="m-0 mt-5 text-center text-[12px] text-slate">FTL Group · Epic Horizon back office</p>
      </div>
    </div>
  );
}
