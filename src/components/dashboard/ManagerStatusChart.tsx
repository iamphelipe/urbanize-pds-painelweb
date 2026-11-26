import { getServiceRequestStatusLabel } from "@/lib/serviceRequestStatus";
import type { ServiceRequestStatus } from "@/types/serviceRequest";

interface ManagerStatusChartProps {
  breakdown: { status: ServiceRequestStatus; total: number }[];
}

export function ManagerStatusChart({ breakdown }: ManagerStatusChartProps) {
  const maximum = Math.max(1, ...breakdown.map(({ total }) => total));

  return (
    <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">Solicitações por status</h2>
      {breakdown.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">Distribuição por status indisponível.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {breakdown.map(({ status, total }) => (
            <li key={status} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3 text-sm text-slate-700">
                <span>{getServiceRequestStatusLabel(status)}</span>
                <span className="font-semibold tabular-nums">{total}</span>
              </div>
              <div aria-hidden="true" className="h-1.5 rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{ width: `${(total / maximum) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
