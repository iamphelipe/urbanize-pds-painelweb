import { NextRequest, NextResponse } from "next/server";
import { proxyManagementReport } from "@/lib/managementReportProxy";
export const dynamic = "force-dynamic";
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ format: string }> },
) {
  const { format } = await context.params;
  if (format !== "pdf" && format !== "xlsx")
    return NextResponse.json({ message: "Formato inválido" }, { status: 400 });
  return proxyManagementReport(request, `/export/${format}`, true);
}
