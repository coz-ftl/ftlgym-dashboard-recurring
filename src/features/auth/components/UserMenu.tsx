"use client";

import { useTransition } from "react";
import { logoutAction } from "../actions";
import type { AuthUser } from "@/lib/auth/types";

type Props = {
  name: string;
  role: string;
  initials: string;
  imageUrl: string | null;
  email: string;
};

export function UserMenu({ name, role, initials, imageUrl, email }: Props) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2 pl-1">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote CDN avatars; avoid next/image remote config for now
        <img
          src={imageUrl}
          alt=""
          className="size-8 rounded-full object-cover ring-1 ring-line"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-600"
        >
          {initials}
        </span>
      )}
      <div className="hidden min-w-0 flex-col leading-4 sm:flex">
        <span className="truncate text-[13px] font-semibold" title={email}>
          {name}
        </span>
        <span className="truncate text-[11px] text-slate">{role}</span>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => logoutAction())}
        className="ml-1 h-8 rounded-lg border border-field-border bg-white px-2.5 text-[12px] font-semibold text-heading hover:bg-field-bg disabled:opacity-60"
      >
        {pending ? "…" : "Sign out"}
      </button>
    </div>
  );
}

/** Map AuthUser into UserMenu props (shared by Topbar). */
export function userMenuProps(user: AuthUser): Props {
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  let name = user.email || "User";
  if (first && last) name = `${first.split(/\s+/)[0]} ${last.charAt(0).toUpperCase()}.`;
  else if (first) {
    const parts = first.split(/\s+/).filter(Boolean);
    name =
      parts.length >= 2
        ? `${parts[0]} ${parts[parts.length - 1]!.charAt(0).toUpperCase()}.`
        : first;
  }

  let initials = (user.email || "U").slice(0, 2).toUpperCase();
  if (first && last) initials = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  else if (first) {
    const parts = first.split(/\s+/).filter(Boolean);
    initials =
      parts.length >= 2
        ? `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase()
        : first.slice(0, 2).toUpperCase();
  }

  return {
    name,
    role: user.roles[0]?.name?.trim() || "Team",
    initials,
    imageUrl: user.userImage,
    email: user.email,
  };
}
