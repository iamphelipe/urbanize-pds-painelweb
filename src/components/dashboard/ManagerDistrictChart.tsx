"use client";

interface ManagerDistrictChartProps {
  districts: {
    district: string;
    total: number;
  }[];
}



export function ManagerDistrictChart({
  districts,
}: ManagerDistrictChartProps) {

    const maxTotal = Math.max(...districts.map((item) => item.total), 1);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Top bairros
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Ranking dos bairros com maior número de ocorrências registradas
          </p>
        </div>

        <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
        Top 5
        </span>
      </div>

      <div className="space-y-4">
        {districts.length === 0 && (
        <p className="text-sm text-slate-500">
            Nenhuma solicitação encontrada.
        </p>
        )}
        {districts.map((district) => (
          <div key={district.district}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                {district.district}
              </span>

              <span className="text-sm font-bold text-slate-900">
                {district.total}
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                style={{
                  width: `${(district.total / maxTotal) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}