import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  ROLE_COOKIE_NAME,
  buildRefreshTokenCookieHeader,
  getRefreshTokenClearCookieOptions,
} from "@/lib/authCookies";
import { isValidOrigin } from "@/lib/validateOrigin";
import { PANEL_ORIGIN } from "@/lib/serverEnv";

const API_URL = process.env.API_URL;

export async function POST() {
  const validOrigin = await isValidOrigin();

  if (!validOrigin) {
    return NextResponse.json(
      { message: "Origem inválida" },
      { status: 403 },
    );
  }

  const cookieStore = await cookies();
  const currentRefreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE_NAME)?.value;

  if (currentRefreshToken) {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        headers: {
          Cookie: buildRefreshTokenCookieHeader(currentRefreshToken),
          Origin: PANEL_ORIGIN,
        },
        cache: "no-store",
      });
    } catch {
      // Mesmo se o backend falhar, limpamos a sessão local do painel.
    }
  }

  cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
  cookieStore.delete(ROLE_COOKIE_NAME);

  cookieStore.set(REFRESH_TOKEN_COOKIE_NAME, "", {
    ...getRefreshTokenClearCookieOptions(),
    maxAge: 0,
  });

  return NextResponse.json({
    message: "Logout realizado com sucesso",
  });
}