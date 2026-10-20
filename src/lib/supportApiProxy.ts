import "server-only";

import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
} from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

interface ForwardSupportRequestOptions {
  path: string;
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
}

export async function forwardSupportRequest({
  path,
  method = "GET",
  body,
}: ForwardSupportRequestOptions) {
  const { token, response: authResponse } = await requireAuthToken();

  if (authResponse) {
    return authResponse;
  }

  const response = await fetch(`${API_URL}/api/support/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined && {
        "Content-Type": "application/json",
      }),
    },
    ...(body !== undefined && {
      body: JSON.stringify(body),
    }),
    cache: "no-store",
  });

  const data = await parseBackendResponse(response);
  const proxiedResponse = NextResponse.json(data, {
    status: response.status,
  });

  proxiedResponse.headers.set("Cache-Control", "no-store");
  proxiedResponse.headers.set("Pragma", "no-cache");

  return proxiedResponse;
}

export function supportProxyInternalError(
  operation: string,
  error: unknown,
) {
  console.error(`Erro ao ${operation} atendimento:`, error);

  return NextResponse.json(
    { message: "Erro interno no servidor" },
    {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
