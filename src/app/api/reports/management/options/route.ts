import type { NextRequest } from "next/server";
import { proxyManagementReport } from "@/lib/managementReportProxy";
export const dynamic = "force-dynamic";
export function GET(request: NextRequest) {
  return proxyManagementReport(request, "/options");
}
