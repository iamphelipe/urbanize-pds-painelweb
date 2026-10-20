import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  ROLE_COOKIE_NAME,
  getRefreshTokenClearCookieOptions,
} from "@/lib/authCookies";
import { isPanelUserRole } from "@/lib/authRoles";
import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

async function clearAccessCookies() {
  const cookieStore = await cookies();

  cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
  cookieStore.delete(ROLE_COOKIE_NAME);
}

async function clearPanelSession() {
  const cookieStore = await cookies();

  cookieStore.delete(ACCESS_TOKEN_COOKIE_NAME);
  cookieStore.delete(ROLE_COOKIE_NAME);

  cookieStore.set(REFRESH_TOKEN_COOKIE_NAME, "", {
    ...getRefreshTokenClearCookieOptions(),
    maxAge: 0,
  });
}

export async function GET() {
  try {
    const { token, response: authResponse } = await requireAuthToken();

    if (authResponse) {
      return authResponse;
    }

    const response = await fetch(`${API_URL}/api/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await parseBackendResponse(response);

    if (response.ok) {
      if (!isPanelUserRole(data?.user?.role)) {
        await clearPanelSession();

        return NextResponse.json(
          { message: "Usuário não autorizado" },
          { status: 403 },
        );
      }

      return NextResponse.json({
        user: data.user,
      });
    }

    if (response.status === 401) {
      await clearAccessCookies();
    } else if (response.status === 403) {
      await clearPanelSession();
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Erro ao consultar sessão:", error);

    return NextResponse.json(
      { message: "Erro interno ao consultar sessão" },
      { status: 500 },
    );
  }
}
