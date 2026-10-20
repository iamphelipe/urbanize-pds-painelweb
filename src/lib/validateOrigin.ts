import { headers } from "next/headers";

import { PANEL_REQUEST_ORIGINS } from "@/lib/serverEnv";

function parseOrigin(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export async function isValidOrigin() {
  const headerStore = await headers();

  const originHeader = headerStore.get("origin");
  const refererHeader = headerStore.get("referer");
  const hostHeader = headerStore.get("host");
  const secFetchSite = headerStore.get("sec-fetch-site");

  const suppliedOrigin = originHeader ?? refererHeader;

  if (suppliedOrigin) {
    const requestOrigin = parseOrigin(suppliedOrigin);

    if (!requestOrigin) {
      return false;
    }

    if (process.env.NODE_ENV === "production") {
      if (!hostHeader) {
        return false;
      }

      return (
        PANEL_REQUEST_ORIGINS.has(requestOrigin) &&
        new URL(requestOrigin).host === hostHeader
      );
    }

    if (!hostHeader) {
      return false;
    }

    return new URL(requestOrigin).host === hostHeader;
  }

  if (secFetchSite === "cross-site") {
    return false;
  }

  return process.env.NODE_ENV !== "production";
}
