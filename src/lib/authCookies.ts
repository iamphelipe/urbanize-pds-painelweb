import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";

export const ACCESS_TOKEN_COOKIE_NAME = "urbanize_token";
export const ROLE_COOKIE_NAME = "urbanize_role";

const DEVELOPMENT_REFRESH_TOKEN_COOKIE_NAME =
  "urbanize_refresh_token";
const PRODUCTION_REFRESH_TOKEN_COOKIE_NAME =
  "__Secure-urbanize_refresh_token";

const REFRESH_TOKEN_PATTERN = /^[A-Fa-f0-9]{128}$/;
const DEFAULT_REFRESH_TOKEN_EXPIRES_DAYS = 7;
const MAX_ACCESS_TOKEN_COOKIE_AGE_SECONDS = 24 * 60 * 60;

export function getRefreshTokenCookieName(
  nodeEnvironment = process.env.NODE_ENV,
) {
  return nodeEnvironment === "production"
    ? PRODUCTION_REFRESH_TOKEN_COOKIE_NAME
    : DEVELOPMENT_REFRESH_TOKEN_COOKIE_NAME;
}

export const REFRESH_TOKEN_COOKIE_NAME =
  getRefreshTokenCookieName();

export function getRefreshTokenMaxAgeSeconds() {
  const expiresDays = Number(
    process.env.REFRESH_TOKEN_EXPIRES_DAYS,
  );

  const maxAgeDays =
    Number.isFinite(expiresDays) && expiresDays > 0
      ? expiresDays
      : DEFAULT_REFRESH_TOKEN_EXPIRES_DAYS;

  return maxAgeDays * 24 * 60 * 60;
}

function getPanelCookieBaseOptions(): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}

function getAccessTokenMaxAgeSeconds(accessToken: string) {
  const tokenSegments = accessToken.split(".");

  if (tokenSegments.length !== 3 || !tokenSegments[1]) {
    return null;
  }

  try {
    let encodedPayload = tokenSegments[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    encodedPayload += "=".repeat(
      (4 - (encodedPayload.length % 4)) % 4,
    );

    const decodedPayload = Uint8Array.from(
      atob(encodedPayload),
      (character) => character.charCodeAt(0),
    );

    const payload = JSON.parse(
      new TextDecoder().decode(decodedPayload),
    ) as { exp?: unknown };

    if (
      typeof payload.exp !== "number" ||
      !Number.isSafeInteger(payload.exp)
    ) {
      return null;
    }

    const remainingSeconds =
      payload.exp - Math.floor(Date.now() / 1000);

    if (remainingSeconds <= 0) {
      return null;
    }

    // A assinatura continua sendo validada pelo backend.
    // O painel usa exp apenas para limitar a persistência do cookie.
    return Math.min(
      remainingSeconds,
      MAX_ACCESS_TOKEN_COOKIE_AGE_SECONDS,
    );
  } catch {
    return null;
  }
}

export function getAccessTokenCookieOptions(
  accessToken: string,
): Partial<ResponseCookie> | null {
  const maxAge = getAccessTokenMaxAgeSeconds(accessToken);

  if (maxAge === null) {
    return null;
  }

  return {
    ...getPanelCookieBaseOptions(),
    maxAge,
  };
}

export function getRoleCookieOptions(): Partial<ResponseCookie> {
  return {
    ...getPanelCookieBaseOptions(),
    maxAge: getRefreshTokenMaxAgeSeconds(),
  };
}

export function getRefreshTokenCookieOptions(): Partial<ResponseCookie> {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/api/auth",
    maxAge: getRefreshTokenMaxAgeSeconds(),
  };
}

export function getRefreshTokenClearCookieOptions(): Partial<ResponseCookie> {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/api/auth",
  };
}

export function extractRefreshTokenFromSetCookie(
  setCookieHeader: string | null,
) {
  if (!setCookieHeader) {
    return null;
  }

  const cookieName = getRefreshTokenCookieName();

  const cookiePairs = setCookieHeader
    .split(/,(?=\s*[^;,=\s]+=[^;,]*)/)
    .map((cookie) => cookie.trim().split(";", 1)[0])
    .filter((cookiePair) =>
      cookiePair.startsWith(`${cookieName}=`),
    );

  if (cookiePairs.length !== 1) {
    return null;
  }

  const encodedToken = cookiePairs[0].slice(
    cookieName.length + 1,
  );

  let refreshToken: string;

  try {
    refreshToken = decodeURIComponent(encodedToken);
  } catch {
    return null;
  }

  return REFRESH_TOKEN_PATTERN.test(refreshToken)
    ? refreshToken
    : null;
}

export function buildRefreshTokenCookieHeader(
  refreshToken: string,
) {
  return `${getRefreshTokenCookieName()}=${refreshToken}`;
}

export const TEMPORARY_PASSWORD_COOKIE = "urbanize_temporary_password";
export const temporaryPasswordCookieOptions: Partial<ResponseCookie> = {
  ...getPanelCookieBaseOptions(), sameSite: "strict", maxAge: 10 * 60,
};
