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

export async function PATCH(_request: Request, { params }: RouteParams) {
  try {
    const originResponse = await requireValidOrigin();

    if (originResponse) return originResponse;

    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    return forwardSupportRequest({
      path: `tickets/${encodeURIComponent(id)}/claim`,
      method: "PATCH",
    });
  } catch (error) {
    return supportProxyInternalError("assumir", error);
  }
}
