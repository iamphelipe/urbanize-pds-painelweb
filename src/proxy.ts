import { NextRequest, NextResponse } from "next/server";
import { getDemandEmailReturnPath } from "@/lib/demandEmailLink";
import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  ROLE_COOKIE_NAME,
  TEMPORARY_PASSWORD_COOKIE,
  getRefreshTokenClearCookieOptions,
} from "@/lib/authCookies";
import {
  isPanelUserRole,
  type PanelUserRole,
} from "@/lib/authRoles";

const ALLOWED_DASHBOARD_SECTIONS: Record<
  PanelUserRole,
  readonly string[]
> = {
  ADMIN: [
    "/dashboard/requests",
    "/dashboard/map",
    "/dashboard/users",
    "/dashboard/abuse-reports",
    "/dashboard/departments",
    "/dashboard/municipalities",
    "/dashboard/support",
    "/dashboard/profile",
    "/dashboard/notifications",
  ],
  MANAGER: [
    "/dashboard/reports",
    "/dashboard/requests",
    "/dashboard/map",
    "/dashboard/users",
    "/dashboard/departments",
    "/dashboard/municipality-regions",
    "/dashboard/executors",
    "/dashboard/support",
    "/dashboard/profile",
    "/dashboard/notifications",
  ],
  DEPARTMENT_MANAGER: [
    "/dashboard/requests",
    "/dashboard/executors",
    "/dashboard/support",
    "/dashboard/profile",
    "/dashboard/notifications",
  ],
  EXECUTOR: [
    "/dashboard/assigned-requests",
    "/dashboard/profile",
    "/dashboard/notifications",
  ],
};

function isDashboardSection(pathname: string, section: string) {
  return pathname === section || pathname.startsWith(`${section}/`);
}

function isDashboardPathAllowed(
  role: PanelUserRole,
  pathname: string,
) {
  if (pathname === "/dashboard") {
    return role !== "DEPARTMENT_MANAGER";
  }

  return ALLOWED_DASHBOARD_SECTIONS[role].some((section) =>
    isDashboardSection(pathname, section),
  );
}

function getDefaultDashboardPath(role: PanelUserRole) {
  if (role === "EXECUTOR") {
    return "/dashboard/assigned-requests";
  }

  if (role === "DEPARTMENT_MANAGER") {
    return "/dashboard/requests";
  }

  return "/dashboard";
}

function clearAuthCookies(response: NextResponse) {
  response.cookies.delete(ACCESS_TOKEN_COOKIE_NAME);
  response.cookies.delete(ROLE_COOKIE_NAME);

  response.cookies.set(REFRESH_TOKEN_COOKIE_NAME, "", {
    ...getRefreshTokenClearCookieOptions(),
    maxAge: 0,
  });
}

export function proxy(request: NextRequest) {
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE_NAME)?.value;
  const role = request.cookies.get(ROLE_COOKIE_NAME)?.value;
  const pathname = request.nextUrl.pathname;

  const isLoginPage = pathname === "/login";
  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isAccountReactivationPage = pathname === "/conta/reativar";
  const isPasswordRecoveryPage = pathname === "/recuperar-senha";
  const isTemporaryPasswordPage = pathname === "/trocar-senha";

  const hasPanelAccess = isPanelUserRole(role);
  const hasActiveAccessToken = Boolean(token && hasPanelAccess);
  const hasRenewableSessionMarker = hasPanelAccess;

  if (isDashboardRoute && request.cookies.has(TEMPORARY_PASSWORD_COOKIE)) {
    return NextResponse.redirect(new URL("/trocar-senha", request.url));
  }

  if (
    isDashboardRoute &&
    !hasActiveAccessToken &&
    !hasRenewableSessionMarker
  ) {
    const loginUrl = new URL("/login", request.url);
    const returnPath = getDemandEmailReturnPath(pathname);
    if (returnPath) loginUrl.searchParams.set("returnTo", returnPath);
    const response = NextResponse.redirect(loginUrl);

    clearAuthCookies(response);

    return response;
  }

  if (
    isDashboardRoute &&
    isPanelUserRole(role) &&
    !isDashboardPathAllowed(role, pathname)
  ) {
    return NextResponse.redirect(
      new URL(getDefaultDashboardPath(role), request.url),
    );
  }

  if (
    isLoginPage && isPanelUserRole(role)
  ) {
    const returnPath = getDemandEmailReturnPath(request.nextUrl.searchParams.get("returnTo"), role);
    return NextResponse.redirect(
      new URL(returnPath ?? getDefaultDashboardPath(role), request.url),
    );
  }

  const response = NextResponse.next();

  if (
    isDashboardRoute ||
    isAccountReactivationPage ||
    isPasswordRecoveryPage || isTemporaryPasswordPage
  ) {
    response.headers.set("Cache-Control", "no-store");
  }

  if (isAccountReactivationPage || isPasswordRecoveryPage || isTemporaryPasswordPage) {
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  return response;
}

export const config = {
  matcher: [
    "/login",
    "/conta/reativar",
    "/recuperar-senha",
    "/trocar-senha",
    "/dashboard/:path*",
  ],
};
