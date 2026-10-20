import { authenticatedFetch } from "@/lib/authenticatedFetch";
import { reportQuery } from "@/lib/managementReportFilters";
import type {
  ManagementReport,
  ReportFilters,
  ReportOptions,
} from "@/types/managementReports";
export async function getManagementReport(
  filters: ReportFilters,
  signal?: AbortSignal,
): Promise<ManagementReport> {
  const response = await authenticatedFetch(
    `/api/reports/management?${reportQuery(filters)}`,
    { cache: "no-store", signal },
  );
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.message ?? "Erro ao carregar relatórios");
  return data;
}
export async function getReportOptions(
  signal?: AbortSignal,
): Promise<ReportOptions> {
  const response = await authenticatedFetch("/api/reports/management/options", {
    cache: "no-store",
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? "Erro ao carregar filtros");
  return data;
}
export async function downloadManagementReport(
  filters: ReportFilters,
  kind: string,
  format: "pdf" | "xlsx",
) {
  const response = await authenticatedFetch(
    `/api/reports/management/export/${format}?${reportQuery(filters)}&report=${encodeURIComponent(kind)}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message ?? "Não foi possível exportar");
  }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `urbanize-${kind}-${filters.startDate}-${filters.endDate}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
