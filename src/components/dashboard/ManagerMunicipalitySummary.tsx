"use client";

interface ManagerMunicipalitySummaryProps {
  municipality: {
    name: string;
    state: string;
  };
  totalRequests: number;
  receivedRequests: number;
}

export function ManagerMunicipalitySummary({
  municipality,
  totalRequests,
  receivedRequests,
}: ManagerMunicipalitySummaryProps) {
  return (
    <div className="mt-8 rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-6 shadow-sm">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">
            Prefeitura vinculada
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {municipality.name}
          </h2>

          <p className="mt-1 text-slate-500">
            {municipality.state}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-slate-500">
              Solicitações
            </p>

            <strong className="mt-2 block text-2xl text-slate-900">
              {totalRequests}
            </strong>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs uppercase text-slate-500">
              Pendentes
            </p>

            <strong className="mt-2 block text-2xl text-orange-600">
              {receivedRequests}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}