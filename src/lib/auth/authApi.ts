import "server-only";

import type { AuthTokens, AuthUser } from "./types";

const DEFAULT_AUTH_BASE = "https://services.ftlhorizon.com";

export class AuthApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthApiError";
  }
}

function authBaseUrl(): string {
  return (process.env.AUTH_API_BASE_URL ?? DEFAULT_AUTH_BASE).replace(/\/$/, "");
}

type LoginApiResponse = {
  status: boolean;
  message: string;
  data?: {
    access_token?: string;
    refresh_token?: string;
    token_type?: string;
    expires?: number;
  } | null;
};

type ReadBearerApiResponse = {
  status: boolean;
  message: string;
  data?: {
    id?: number;
    email?: string;
    first_name?: string;
    last_name?: string;
    role_ids?: string[];
    club_ids?: string[];
    roles?: Array<{ id?: string; name?: string }>;
    clubs?: Array<{ id?: string; name?: string }>;
    user_image?: string | null;
    position_id?: number | null;
    sub?: string;
  } | null;
};

async function parseJson<T>(response: Response): Promise<T | null> {
  const text = (await response.text()).trim();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** POST /auth/v1/login */
export async function loginWithPassword(email: string, password: string): Promise<AuthTokens> {
  const base = authBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${base}/auth/v1/login`, {
      method: "POST",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new AuthApiError("Could not reach the login service. Try again in a moment.");
  }

  const body = await parseJson<LoginApiResponse>(response);

  if (!response.ok || !body?.status) {
    const message =
      (body?.message && body.message.trim()) ||
      (response.status === 401 || response.status === 403
        ? "Email or password is incorrect."
        : `Login failed (HTTP ${response.status}).`);
    throw new AuthApiError(message);
  }

  const accessToken = body.data?.access_token?.trim() ?? "";
  const refreshToken = body.data?.refresh_token?.trim() ?? "";
  if (!accessToken) {
    throw new AuthApiError("Login succeeded but no access token was returned.");
  }

  return {
    accessToken,
    refreshToken,
    tokenType: body.data?.token_type?.trim() || "Bearer",
    expiresIn: Number(body.data?.expires) || 43_200,
  };
}

/** GET /auth/v1/readbearer */
export async function readBearer(accessToken: string): Promise<AuthUser> {
  const base = authBaseUrl();
  let response: Response;
  try {
    response = await fetch(`${base}/auth/v1/readbearer`, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    throw new AuthApiError("Could not verify your session. Try signing in again.");
  }

  const body = await parseJson<ReadBearerApiResponse>(response);

  if (!response.ok || !body?.status || !body.data) {
    const message =
      (body?.message && body.message.trim()) ||
      (response.status === 401 || response.status === 403
        ? "Your session is invalid. Please sign in again."
        : `Could not load your profile (HTTP ${response.status}).`);
    throw new AuthApiError(message);
  }

  const data = body.data;
  return {
    id: Number(data.id) || 0,
    email: String(data.email ?? "").trim(),
    firstName: String(data.first_name ?? "").trim(),
    lastName: String(data.last_name ?? "").trim(),
    roleIds: Array.isArray(data.role_ids) ? data.role_ids.map(String) : [],
    clubIds: Array.isArray(data.club_ids) ? data.club_ids.map(String) : [],
    roles: Array.isArray(data.roles)
      ? data.roles
          .map((role) => ({ id: String(role.id ?? ""), name: String(role.name ?? "").trim() }))
          .filter((role) => role.id || role.name)
      : [],
    clubs: Array.isArray(data.clubs)
      ? data.clubs
          .map((club) => ({ id: String(club.id ?? ""), name: String(club.name ?? "").trim() }))
          .filter((club) => club.id || club.name)
      : [],
    userImage: typeof data.user_image === "string" && data.user_image.trim() ? data.user_image.trim() : null,
    positionId: data.position_id == null ? null : Number(data.position_id),
    sub: String(data.sub ?? "").trim(),
  };
}
