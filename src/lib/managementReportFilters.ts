import type { ReportFilters } from "@/types/managementReports";
export function reportToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(now);
}
export function reportPreset(days: number, now = new Date()): ReportFilters {
  const endDate = reportToday(now);
  const start = new Date(`${endDate}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { startDate: start.toISOString().slice(0, 10), endDate };
}
export function reportQuery(filters: ReportFilters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters))
    if (value) query.set(key, value);
  return query.toString();
}
export function reportFilterError(
  filters: ReportFilters,
  today = reportToday(),
) {
  const validDay = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  if (!validDay(filters.startDate) || !validDay(filters.endDate))
    return "Informe as duas datas válidas.";
  const days =
    (Date.parse(filters.endDate) - Date.parse(filters.startDate)) / 86400000 +
    1;
  if (
    filters.startDate < "2020-01-01" ||
    filters.endDate > today ||
    days < 1 ||
    days > 366
  )
    return "Selecione até 366 dias, entre 2020 e hoje.";
  return null;
}
export function reportVariation(current: number, previous: number) {
  return previous === 0 ? null : ((current - previous) / previous) * 100;
}
