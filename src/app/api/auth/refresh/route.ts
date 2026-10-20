import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isPanelUserRole } from "@/lib/authRoles";

import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  ROLE_COOKIE_NAME,
  buildRefreshTokenCookieHeader,
  extractRefreshTokenFromSetCookie,
  getAccessTokenCookieOptions,
  getRefreshTokenClearCookieOptions,
  getRefreshTokenCookieOptions,
  getRoleCookieOptions,
} from "@/lib/authCookies";
import { isValidOrigin } from "@/lib/validateOrigin";
import { PANEL_ORIGIN } from "@/lib/serverEnv";

const API_URL = process.env.API_URL;

export async function POST() {
  const validOrigin = await isValidOrigin();

  if (!validOrigin) {
    return NextResponse.json({ message: "Origem inválida" }, { status: 403 });
  }

  const cookieStore = await cookies();
  const currentRefreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE_NAME)?.value;

  if (!currentRefreshToken) {
    cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
    cookieStore.delete(ROLE_COOKIE_NAME);

    cookieStore.set(REFRESH_TOKEN_COOKIE_NAME, "", {
      ...getRefreshTokenClearCookieOptions(),
      maxAge: 0,
    });

    return NextResponse.json(
      { message: "Sessão expirada. Faça login novamente." },
      { status: 401 },
    );
  }

  const response = await fetch(`${API_URL}/api/auth/refresh`, {
    method: "POST",
    headers: {
      Cookie: buildRefreshTokenCookieHeader(currentRefreshToken),
      Origin: PANEL_ORIGIN,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    return NextResponse.json(
      {
        message: data?.message || "Sessão expirada. Faça login novamente.",
      },
      { status: response.status },
    );
  }

  if (!isPanelUserRole(data.user?.role)) {
    cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
    cookieStore.delete(ROLE_COOKIE_NAME);

    cookieStore.set(REFRESH_TOKEN_COOKIE_NAME, "", {
      ...getRefreshTokenClearCookieOptions(),
      maxAge: 0,
    });

    return NextResponse.json(
      { message: "Usuário não autorizado" },
      { status: 403 },
    );
  }

  const newRefreshToken = extractRefreshTokenFromSetCookie(
    response.headers.get("set-cookie"),
  );

  if (!newRefreshToken) {
    cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
    cookieStore.delete(ROLE_COOKIE_NAME);

    cookieStore.set(REFRESH_TOKEN_COOKIE_NAME, "", {
      ...getRefreshTokenClearCookieOptions(),
      maxAge: 0,
    });

    return NextResponse.json(
      { message: "Erro ao renovar sessão. Faça login novamente." },
      { status: 401 },
    );
  }

  const accessToken =
    typeof data.token === "string" ? data.token : "";
  const accessTokenCookieOptions =
    getAccessTokenCookieOptions(accessToken);

  if (!accessTokenCookieOptions) {
    cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
    cookieStore.delete(ROLE_COOKIE_NAME);

    cookieStore.set(REFRESH_TOKEN_COOKIE_NAME, "", {
      ...getRefreshTokenClearCookieOptions(),
      maxAge: 0,
    });

    return NextResponse.json(
      { message: "Resposta de renovação inválida" },
      { status: 502 },
    );
  }

  cookieStore.set(
    ACCESS_TOKEN_COOKIE_NAME,
    accessToken,
    accessTokenCookieOptions,
  );

  cookieStore.set(
    ROLE_COOKIE_NAME,
    data.user.role,
    getRoleCookieOptions(),
  );

  cookieStore.set(
    REFRESH_TOKEN_COOKIE_NAME,
    newRefreshToken,
    getRefreshTokenCookieOptions(),
  );

  return NextResponse.json({
    user: data.user,
  });
}
