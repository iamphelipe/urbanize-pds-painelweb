import { adminUserProxy } from "@/lib/adminUserProxy";
import { uuidSchema, validationErrorResponse } from "@/validators/apiValidator";

export async function PATCH(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const body = await request.json().catch(() => null);
  const department = uuidSchema.safeParse(body?.departmentId);
  if (!uuidSchema.safeParse(userId).success || !department.success) return validationErrorResponse();
  return adminUserProxy(request, `/users/executors/${userId}/department`, { departmentId: department.data });
}
