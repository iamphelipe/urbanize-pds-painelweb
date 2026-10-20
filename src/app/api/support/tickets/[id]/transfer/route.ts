import { requireValidOrigin } from "@/lib/apiSecurity";
import {
  forwardSupportRequest,
  supportProxyInternalError,
} from "@/lib/supportApiProxy";
import {
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";
import { supportTransferPayloadSchema } from "@/validators/supportValidator";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    const body = supportTransferPayloadSchema.safeParse(
      await request.json().catch(() => null),
    );

    if (!body.success) {
      return validationErrorResponse();
    }

    return forwardSupportRequest({
      path: `tickets/${encodeURIComponent(id)}/transfer`,
      method: "POST",
      body: body.data,
    });
  } catch (error) {
    return supportProxyInternalError("encaminhar", error);
  }
}
