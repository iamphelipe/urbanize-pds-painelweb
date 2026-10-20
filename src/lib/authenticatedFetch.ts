"use client";

import { isPanelUserRole } from "@/lib/authRoles";
import type { User } from "@/types/auth";

const SESSION_REFRESH_LOCK = "urbanize-session-refresh";

let refreshPromise: Promise<User | null> | null = null;

async function readUserFromResponse(
  response: Response,
): Promise<User | null> {
  if (!response.ok) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!isPanelUserRole(data?.user?.role)) {
    return null;
  }

  return data.user as User;
}

async function requestCurrentUser() {
  try {
    const response = await fetch("/api/auth/me", {
      cache: "no-store",
      credentials: "same-origin",
    });

    return readUserFromResponse(response);
  } catch {
    return null;
  }
}

async function requestSessionRefresh() {
  try {
    const response = await fetch("/api/auth/refresh", {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
    });

    const refreshedUser = await readUserFromResponse(response);

    if (refreshedUser) {
      return refreshedUser;
    }

    // Another tab may have won the atomic rotation.
    return requestCurrentUser();
  } catch {
    return null;
  }
}

async function runSessionRefresh() {
  if (
    typeof navigator !== "undefined" &&
    navigator.locks
  ) {
    return navigator.locks.request(
      SESSION_REFRESH_LOCK,
      async () => {
        const currentUser = await requestCurrentUser();

        if (currentUser) {
          return currentUser;
        }

        return requestSessionRefresh();
      },
    );
  }

  return null;
}

export function refreshSessionSingleFlight() {
  if (!refreshPromise) {
    refreshPromise = runSessionRefresh().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

function isSessionMutationUrl(url: string | URL) {
  const pathname =
    typeof url === "string" ? url : url.pathname;

  return (
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/refresh" ||
    pathname === "/api/auth/logout"
  );
}

export async function authenticatedFetch(
  input: string | URL,
  init?: RequestInit,
) {
  const response = await fetch(input, {
    ...init,
    credentials: "same-origin",
  });

  if (
    response.status !== 401 ||
    isSessionMutationUrl(input)
  ) {
    return response;
  }

  const refreshedUser = await refreshSessionSingleFlight();

  if (!refreshedUser) {
    return response;
  }

  return fetch(input, {
    ...init,
    credentials: "same-origin",
  });
}
