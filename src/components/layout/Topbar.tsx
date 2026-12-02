"use client";

import { usePathname } from "next/navigation";
import { Fragment, Suspense } from "react";
import { MenuIcon, SearchIcon } from "@/components/icons";
import { matchPath, subscriptionDetail } from "@/config/navigation";
import { RefreshDataButton } from "./RefreshDataButton";

type Crumb = { label: string; current?: boolean };

function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[13px] text-slate">
      {crumbs.map((crumb, i) => (
        <Fragment key={`${crumb.label}-${i}`}>
          {i > 0 ? <span aria-hidden="true">/</span> : null}
          <span
            aria-current={crumb.current ? "page" : undefined}
            className={crumb.current ? "font-semibold text-ink" : undefined}
          >
            {crumb.label}
          </span>
        </Fragment>
      ))}
    </nav>
  );
}

function BreadcrumbWithPath() {
  const match = matchPath(usePathname());
  const crumbs: Crumb[] = [{ label: "Monthly AutoPay" }];
  if (match) {
    crumbs.push({ label: match.group.title });
    if (match.isDetail) {
      crumbs.push({ label: match.item.label });
      crumbs.push({ label: subscriptionDetail.title, current: true });
    } else {
      crumbs.push({ label: match.item.label, current: true });
    }
  }
  return <Breadcrumb crumbs={crumbs} />;
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="inline-flex size-9 items-center justify-center rounded-lg border border-field-border bg-white text-heading hover:bg-field-bg lg:hidden"
        >
          <MenuIcon />
        </button>
        <Suspense fallback={<Breadcrumb crumbs={[{ label: "Monthly AutoPay" }]} />}>
          <BreadcrumbWithPath />
        </Suspense>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex items-center">
          <span className="pointer-events-none absolute left-2.5 text-slate">
            <SearchIcon />
          </span>
          <input
            type="search"
            aria-label="Search members or subscriptions"
            placeholder="Search member, ID or subscription"
            className="h-9 w-[260px] max-w-full rounded-lg border border-field-border bg-field-bg pr-3 pl-[34px] text-[13px] text-ink placeholder:text-slate"
          />
        </div>

        <select
          aria-label="Club scope"
          defaultValue="All clubs"
          className="h-9 rounded-lg border border-field-border bg-white px-2.5 text-[13px] text-ink"
        >
          <option>All clubs</option>
          <option>Jakarta clubs</option>
          <option>Bali clubs</option>
        </select>

        <RefreshDataButton />

        <div className="flex items-center gap-2 pl-1">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600"
          >
            RK
          </span>
          <div className="flex flex-col leading-4">
            <span className="text-[13px] font-semibold">Rina K.</span>
            <span className="text-[11px] text-slate">Management</span>
          </div>
        </div>
      </div>
    </header>
  );
}
