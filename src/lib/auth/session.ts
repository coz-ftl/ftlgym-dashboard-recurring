import "server-only";

import { cookies } from "next/headers";
import type { AuthSession, AuthUser } from "./types";

export const ACCESS_TOKEN_COOKIE = "ftl_access_token";
export const REFRESH_TOKEN_COOKIE = "ftl_refresh_token";
export const SESSION_USER_COOKIE = "ftl_session_user";
export const SESSION_EXPIRES_COOKIE = "ftl_session_expires";

const COOKIE_PATH = "/";

function cookieSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

function baseCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: COOKIE_PATH,
    maxAge,
  };
}

/** Short display name for the topbar, e.g. "Kosasih W." */
export function displayName(user: AuthUser): string {
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  if (first && last) {
    const initial = last.charAt(0).toUpperCase();
    return `${first.split(/\s+/)[0]} ${initial}.`;
  }
  if (first) {
    const parts = first.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[parts.length - 1]!.charAt(0).toUpperCase()}.`;
    }
    return first;
  }
  return user.email || "User";
}

/** Initials for the avatar fallback, e.g. "KW". */
export function displayInitials(user: AuthUser): string {
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  if (first && last) return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  if (first) {
    const parts = first.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
    }
    return first.slice(0, 2).toUpperCase();
  }
  return (user.email || "U").slice(0, 2).toUpperCase();
}

/** Primary role label, e.g. "IT Developer". */
export function displayRole(user: AuthUser): string {
  return user.roles[0]?.name?.trim() || "Team";
}

export async function createSession(session: AuthSession): Promise<void> {
  const jar = await cookies();
  const maxAge = Math.max(60, Math.floor((session.expiresAt - Date.now()) / 1000));
  const opts = baseCookieOptions(maxAge);

  jar.set(ACCESS_TOKEN_COOKIE, session.accessToken, opts);
  jar.set(REFRESH_TOKEN_COOKIE, session.refreshToken, opts);
  jar.set(SESSION_USER_COOKIE, JSON.stringify(session.user), opts);
  jar.set(SESSION_EXPIRES_COOKIE, String(session.expiresAt), opts);
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  const clear = { httpOnly: true, sameSite: "lax" as const, secure: cookieSecure(), path: COOKIE_PATH, maxAge: 0 };
  jar.set(ACCESS_TOKEN_COOKIE, "", clear);
  jar.set(REFRESH_TOKEN_COOKIE, "", clear);
  jar.set(SESSION_USER_COOKIE, "", clear);
  jar.set(SESSION_EXPIRES_COOKIE, "", clear);
}

export async function getAccessToken(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(ACCESS_TOKEN_COOKIE)?.value?.trim();
  return token || null;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const jar = await cookies();
  const token = jar.get(ACCESS_TOKEN_COOKIE)?.value?.trim();
  if (!token) return null;

  const expiresRaw = jar.get(SESSION_EXPIRES_COOKIE)?.value;
  const expiresAt = expiresRaw ? Number(expiresRaw) : NaN;
  if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
    await clearSession();
    return null;
  }

  const raw = jar.get(SESSION_USER_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<AuthSession | null> {
  const jar = await cookies();
  const accessToken = jar.get(ACCESS_TOKEN_COOKIE)?.value?.trim();
  if (!accessToken) return null;

  const refreshToken = jar.get(REFRESH_TOKEN_COOKIE)?.value?.trim() ?? "";
  const expiresAt = Number(jar.get(SESSION_EXPIRES_COOKIE)?.value);
  if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
    await clearSession();
    return null;
  }

  const user = await getSessionUser();
  if (!user) return null;

  return {
    accessToken,
    refreshToken,
    expiresAt: Number.isFinite(expiresAt) ? expiresAt : Date.now() + 43_200_000,
    user,
  };
}
