import { requireValidOrigin } from "@/lib/apiSecurity";
import {
  forwardSupportRequest,
  supportProxyInternalError,
} from "@/lib/supportApiProxy";
import {
  uuidSchema,
  validationErrorResponse,
} from "@/validators/apiValidator";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, { params }: RouteParams) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    return forwardSupportRequest({
      path: `tickets/${encodeURIComponent(id)}/read`,
      method: "POST",
    });
  } catch (error) {
    return supportProxyInternalError("marcar como lido o", error);
  }
}
