import { NextResponse } from "next/server";

import {
  parseBackendResponse,
  requireAuthToken,
  requireValidOrigin,
} from "@/lib/apiSecurity";

const API_URL = process.env.API_URL;

export async function GET() {
  const originResponse = await requireValidOrigin();

  if (originResponse) return originResponse;

  const { token, response: authResponse } = await requireAuthToken();

  if (authResponse) return authResponse;

  const response = await fetch(`${API_URL}/api/dashboard/executor/stats`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const data = await parseBackendResponse(response);

  return NextResponse.json(data, {
    status: response.status,
  });
}
