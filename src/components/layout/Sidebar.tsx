"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { NavIconSvg } from "@/components/icons";
import { matchPath, navGroups } from "@/config/navigation";
import { NavPendingReporter } from "./TopProgressBar";

type PanelProps = {
  activeId: string | null;
  open: boolean;
  onNavigate: () => void;
};

function SidebarPanel({ activeId, open, onNavigate }: PanelProps) {
  return (
    <aside
      data-open={open}
      className="fixed inset-y-0 left-0 z-40 flex w-[248px] -translate-x-full flex-col gap-5 overflow-y-auto bg-navy-900 px-3.5 pt-5 pb-7 text-nav-text transition-transform duration-200 data-[open=true]:translate-x-0 lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:shrink-0 lg:translate-x-0"
    >
      <nav aria-label="Main navigation" className="flex flex-col gap-5">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-lg bg-blue-600 text-[13px] font-extrabold text-white"
          >
            EH
          </span>
          <div className="flex flex-col">
            <span className="text-[15px] font-bold text-white">Epic Horizon</span>
            <span className="text-[11px] text-nav-muted">FTL Group back office</span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5 rounded-[10px] bg-white/6 px-2.5 pt-2.5 pb-3">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-nav-muted uppercase">
            Membership Management
          </span>
          <span className="text-sm font-bold text-white">Monthly AutoPay</span>
        </div>

        {navGroups.map((group) => (
          <div key={group.title} className="flex flex-col gap-0.5">
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] text-nav-muted uppercase">
              {group.title}
            </div>
            {group.items.map((item) => {
              const active = item.id === activeId;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  prefetch={false}
                  onClick={() => {
                    onNavigate();
                    // Approvals should always re-fetch when opened from the menu
                    // (including when already on /approvals).
                    if (item.id === "approvals" && typeof window !== "undefined") {
                      window.dispatchEvent(new Event("ftl:approvals-open"));
                    }
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] no-underline transition-colors ${
                    active
                      ? "bg-white/12 font-bold text-white"
                      : "font-medium text-nav-text hover:bg-white/6 hover:text-white"
                  }`}
                >
                  <NavIconSvg name={item.icon} />
                  <span>{item.label}</span>
                  <NavPendingReporter />
                  {item.badge ? (
                    <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1.5 text-[11px] font-bold text-navy-900">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}

function SidebarWithPath({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const activeId = matchPath(pathname)?.item.id ?? null;
  return <SidebarPanel activeId={activeId} open={open} onNavigate={onClose} />;
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      ) : null}
      {/* usePathname can suspend (cacheComponents); the fallback is the same sidebar without an active item. */}
      <Suspense fallback={<SidebarPanel activeId={null} open={open} onNavigate={onClose} />}>
        <SidebarWithPath open={open} onClose={onClose} />
      </Suspense>
    </>
  );
}
