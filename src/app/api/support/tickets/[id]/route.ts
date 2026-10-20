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

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    if (!uuidSchema.safeParse(id).success) {
      return validationErrorResponse();
    }

    return forwardSupportRequest({
      path: `tickets/${encodeURIComponent(id)}`,
    });
  } catch (error) {
    return supportProxyInternalError("consultar", error);
  }
}
