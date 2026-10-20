import type { NextRequest } from "next/server";

import {
  forwardSupportRequest,
  supportProxyInternalError,
} from "@/lib/supportApiProxy";
import { validationErrorResponse } from "@/validators/apiValidator";
import { supportListQuerySchema } from "@/validators/supportValidator";

export async function GET(request: NextRequest) {
  try {
    const query = supportListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );

    if (!query.success) {
      return validationErrorResponse();
    }

    const searchParams = new URLSearchParams({
      page: String(query.data.page),
      limit: String(query.data.limit),
    });

    if (query.data.status) searchParams.set("status", query.data.status);
    if (query.data.scope) searchParams.set("scope", query.data.scope);
    if (query.data.category) {
      searchParams.set("category", query.data.category);
    }
    if (query.data.search) searchParams.set("search", query.data.search);
    if (query.data.mine !== undefined) {
      searchParams.set("mine", String(query.data.mine));
    }

    return forwardSupportRequest({
      path: `tickets?${searchParams.toString()}`,
    });
  } catch (error) {
    return supportProxyInternalError("listar", error);
  }
}
