import { adminUserProxy } from "@/lib/adminUserProxy";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";

export async function POST(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  if (!uuidSchema.safeParse(userId).success) return validationErrorResponse();
  return adminUserProxy(request, `/users/${userId}/temporary-password`);
}
