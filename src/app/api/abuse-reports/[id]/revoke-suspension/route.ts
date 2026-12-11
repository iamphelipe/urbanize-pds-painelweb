import { abuseReportProxy } from "@/lib/abuseReportProxy";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return validationErrorResponse();
  return abuseReportProxy(request, `/abuse-reports/${id}/revoke-suspension`);
}
