import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  ROLE_COOKIE_NAME,
  TEMPORARY_PASSWORD_COOKIE,
  temporaryPasswordCookieOptions,
  getRefreshTokenClearCookieOptions,
  extractRefreshTokenFromSetCookie,
  getAccessTokenCookieOptions,
  getRefreshTokenCookieOptions,
  getRoleCookieOptions,
} from "@/lib/authCookies";

import { isValidOrigin } from "@/lib/validateOrigin";
import { loginPayloadSchema } from "@/validators/apiValidator";
import { isPanelUserRole } from "@/lib/authRoles";

const API_URL = process.env.API_URL;

export async function POST(request: Request) {
  const validOrigin = await isValidOrigin();

  if (!validOrigin) {
    return NextResponse.json({ message: "Origem inválida" }, { status: 403 });
  }

  try {
    const parsedBody = loginPayloadSchema.safeParse(await request.json());

    if (!parsedBody.success) {
      return NextResponse.json({ message: "Dados inválidos" }, { status: 400 });
    }

    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsedBody.data),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { message: data.message || "Erro ao fazer login" },
        { status: response.status },
      );
    }

    if (data.passwordChangeRequired === true && typeof data.ticket === "string" && data.ticket.length <= 2048) {
      const store = await cookies();
      store.delete(ACCESS_TOKEN_COOKIE_NAME);
      store.delete(ROLE_COOKIE_NAME);
      store.set(REFRESH_TOKEN_COOKIE_NAME, "", { ...getRefreshTokenClearCookieOptions(), maxAge: 0 });
      store.set(TEMPORARY_PASSWORD_COOKIE, data.ticket, temporaryPasswordCookieOptions);
      return NextResponse.json({ passwordChangeRequired: true }, { headers: { "Cache-Control": "no-store" } });
    }

    if (!isPanelUserRole(data.user?.role)) {
      return NextResponse.json(
        { message: "Você não tem permissão para acessar o painel Urbanize." },
        { status: 403 },
      );
    }

    const accessToken =
      typeof data.token === "string" ? data.token : "";
    const accessTokenCookieOptions =
      getAccessTokenCookieOptions(accessToken);

    if (!accessTokenCookieOptions) {
      return NextResponse.json(
        { message: "Resposta de autenticação inválida" },
        { status: 502 },
      );
    }

    const refreshToken = extractRefreshTokenFromSetCookie(
      response.headers.get("set-cookie"),
    );

    if (!refreshToken) {
      return NextResponse.json(
        { message: "Erro ao iniciar sessão. Tente novamente." },
        { status: 500 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(TEMPORARY_PASSWORD_COOKIE, "", { ...temporaryPasswordCookieOptions, maxAge: 0 });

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
      refreshToken,
      getRefreshTokenCookieOptions(),
    );

    return NextResponse.json({
      user: data.user,
    });
  } catch {
    return NextResponse.json(
      { message: "Erro interno ao fazer login" },
      { status: 500 },
    );
  }
}
