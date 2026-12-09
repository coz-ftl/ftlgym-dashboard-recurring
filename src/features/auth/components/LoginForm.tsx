"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { PENDING_DATA_REFRESH_KEY } from "@/components/layout/TopProgressBar";
import { loginAction } from "../actions";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await loginAction(formData);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      // Refresh already started in loginAction; flag so the dashboard progress bar follows it.
      try {
        sessionStorage.setItem(PENDING_DATA_REFRESH_KEY, "1");
      } catch {
        // sessionStorage may be unavailable
      }
      const next = searchParams.get("next");
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
      router.replace(target);
      router.refresh();
    });
  }

  return (
    <form action={onSubmit} className="flex w-full flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-heading">Work email</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          disabled={pending}
          placeholder="name@ftlhorizon.com"
          className="h-11 rounded-lg border border-field-border bg-white px-3.5 text-sm text-ink outline-none placeholder:text-slate/70 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:bg-field-bg"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-heading">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={pending}
          placeholder="Enter your password"
          className="h-11 rounded-lg border border-field-border bg-white px-3.5 text-sm text-ink outline-none placeholder:text-slate/70 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 disabled:bg-field-bg"
        />
      </label>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-[13px] leading-5 text-danger"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-1 inline-flex h-11 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-600/90 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
