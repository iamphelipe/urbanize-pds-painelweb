import "server-only";

type VercelHostVariable =
  | "VERCEL_URL"
  | "VERCEL_BRANCH_URL"
  | "VERCEL_PROJECT_PRODUCTION_URL";

function parseHttpOrigin(rawValue: string, name: string) {
  let url: URL;

  try {
    url = new URL(rawValue);
  } catch {
    throw new Error(`${name} deve ser uma URL válida`);
  }

  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(`${name} deve ser uma origem HTTP(S) válida`);
  }

  return url.origin;
}

function readVercelOrigin(name: VercelHostVariable) {
  const host = process.env[name]?.trim();

  if (!host) {
    return null;
  }

  if (
    host.includes("://") ||
    host.includes("/") ||
    host.includes("\\") ||
    host.includes("@")
  ) {
    throw new Error(`${name} deve conter somente um host válido`);
  }

  return parseHttpOrigin(`https://${host}`, name);
}

function readPanelOrigin() {
  const configuredOrigin = process.env.PANEL_ORIGIN?.trim();

  if (configuredOrigin) {
    return parseHttpOrigin(configuredOrigin, "PANEL_ORIGIN");
  }

  const vercelProductionOrigin = readVercelOrigin(
    "VERCEL_PROJECT_PRODUCTION_URL",
  );

  if (vercelProductionOrigin) {
    return vercelProductionOrigin;
  }

  throw new Error("PANEL_ORIGIN é obrigatória");
}

function readRealtimeOrigin() {
  const configuredOrigin =
    process.env.REALTIME_URL?.trim() || process.env.API_URL?.trim();

  if (!configuredOrigin) {
    throw new Error("REALTIME_URL ou API_URL é obrigatória");
  }

  return parseHttpOrigin(configuredOrigin, "REALTIME_URL");
}

function readPanelRequestOrigins() {
  if (process.env.VERCEL_ENV !== "preview") {
    return new Set([PANEL_ORIGIN]);
  }

  const previewOrigins = [
    readVercelOrigin("VERCEL_URL"),
    readVercelOrigin("VERCEL_BRANCH_URL"),
  ].filter((origin): origin is string => Boolean(origin));

  if (previewOrigins.length === 0) {
    throw new Error(
      "VERCEL_URL ou VERCEL_BRANCH_URL é obrigatória em preview",
    );
  }

  return new Set(previewOrigins);
}

export const PANEL_ORIGIN = readPanelOrigin();
export const PANEL_REQUEST_ORIGINS = readPanelRequestOrigins();
export const REALTIME_ORIGIN = readRealtimeOrigin();
