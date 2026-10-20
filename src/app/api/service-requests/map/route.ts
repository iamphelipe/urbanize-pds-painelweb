import { NextRequest, NextResponse } from "next/server";

import { parseBackendResponse, requireAuthToken } from "@/lib/apiSecurity";
import {
  serviceRequestMapQuerySchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

const API_URL = process.env.API_URL;

export async function GET(request: NextRequest) {
  const { token, response: authResponse } = await requireAuthToken();

  if (authResponse) {
    return authResponse;
  }

  const query = serviceRequestMapQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );

  if (!query.success) {
    return validationErrorResponse();
  }

  const searchParams = new URLSearchParams();

  if (query.data.status) {
    searchParams.set("status", query.data.status);
  }

  if (query.data.categoryId) {
    searchParams.set("categoryId", query.data.categoryId);
  }

  if (query.data.city) {
    searchParams.set("city", query.data.city);
  }

  const queryString = searchParams.toString();

  const response = await fetch(
    `${API_URL}/api/service-requests/map${
      queryString ? `?${queryString}` : ""
    }`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    },
  );

  const data = await parseBackendResponse(response);

  return NextResponse.json(data, {
    status: response.status,
  });
}
