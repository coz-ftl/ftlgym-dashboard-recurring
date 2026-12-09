"use server";

import { redirect } from "next/navigation";
import { AuthApiError, loginWithPassword, readBearer } from "@/lib/auth/authApi";
import { clearSession, createSession, getSessionUser } from "@/lib/auth/session";
import type { AuthUser, LoginResult } from "@/lib/auth/types";
import { refreshData } from "@/lib/refreshData";

export async function loginAction(formData: FormData): Promise<LoginResult> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { ok: false, message: "Enter your email and password." };
  }

  try {
    const tokens = await loginWithPassword(email, password);
    const user = await readBearer(tokens.accessToken);
    await createSession({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: Date.now() + tokens.expiresIn * 1000,
      user,
    });
    // Same as the topbar "Refresh data" button: reload lists in the background.
    await refreshData();
    return { ok: true, user };
  } catch (error) {
    if (error instanceof AuthApiError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Something went wrong while signing in." };
  }
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/login");
}

/** Current signed-in user for server components, or null. */
export async function currentUserAction(): Promise<AuthUser | null> {
  return getSessionUser();
}
