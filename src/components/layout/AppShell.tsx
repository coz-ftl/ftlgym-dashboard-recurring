"use client";

import { useState } from "react";
import type { AuthUser } from "@/lib/auth/types";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children, user }: { children: React.ReactNode; user: AuthUser }) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-canvas">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setNavOpen(true)} user={user} />
        <main className="w-full max-w-[1240px] flex-1 px-4 pt-7 pb-12 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
