/** Tokens returned by POST /auth/v1/login */
export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  /** Lifetime in seconds from login. */
  expiresIn: number;
};

export type AuthRole = {
  id: string;
  name: string;
};

export type AuthClub = {
  id: string;
  name: string;
};

/** User payload from GET /auth/v1/readbearer (fields we use in the app). */
export type AuthUser = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  roleIds: string[];
  clubIds: string[];
  roles: AuthRole[];
  clubs: AuthClub[];
  userImage: string | null;
  positionId: number | null;
  sub: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  /** Unix ms when the access token should be treated as expired. */
  expiresAt: number;
  user: AuthUser;
};

export type LoginResult =
  | { ok: true; user: AuthUser }
  | { ok: false; message: string };
