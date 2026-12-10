import { abuseReportProxy } from "@/lib/abuseReportProxy";

export async function GET(request: Request) {
  return abuseReportProxy(request, `/abuse-reports${new URL(request.url).search}`);
}
