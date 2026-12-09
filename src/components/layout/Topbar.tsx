"use client";

import { usePathname } from "next/navigation";
import { Fragment, Suspense } from "react";
import { MenuIcon } from "@/components/icons";
import { matchPath, subscriptionDetail } from "@/config/navigation";
import { UserMenu, userMenuProps } from "@/features/auth/components/UserMenu";
import type { AuthUser } from "@/lib/auth/types";
import { MemberSearch } from "./MemberSearch";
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

export function Topbar({ onMenu, user }: { onMenu: () => void; user: AuthUser }) {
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
        <MemberSearch />

        <RefreshDataButton />

        <UserMenu {...userMenuProps(user)} />
      </div>
    </header>
  );
}
