import type { NextRequest } from "next/server";

import {
  requireValidOrigin,
} from "@/lib/apiSecurity";
import {
  forwardSupportRequest,
  supportProxyInternalError,
} from "@/lib/supportApiProxy";
import {
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";
import {
  supportMessageListQuerySchema,
  supportMessagePayloadSchema,
} from "@/validators/supportValidator";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    const query = supportMessageListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );

    if (!query.success) {
      return validationErrorResponse();
    }

    const searchParams = new URLSearchParams({
      limit: String(query.data.limit),
    });

    if (query.data.cursor) {
      searchParams.set("cursor", query.data.cursor);
    }

    return forwardSupportRequest({
      path: `tickets/${encodeURIComponent(id)}/messages?${searchParams.toString()}`,
    });
  } catch (error) {
    return supportProxyInternalError("listar mensagens do", error);
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    const body = supportMessagePayloadSchema.safeParse(
      await request.json().catch(() => null),
    );

    if (!body.success) {
      return validationErrorResponse();
    }

    return forwardSupportRequest({
      path: `tickets/${encodeURIComponent(id)}/messages`,
      method: "POST",
      body: body.data,
    });
  } catch (error) {
    return supportProxyInternalError("enviar mensagem no", error);
  }
}
