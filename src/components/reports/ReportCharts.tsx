"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ManagementReport } from "@/types/managementReports";
export function ReportBarChart({
  data,
  label,
}: {
  data: { name: string; total: number }[];
  label: string;
}) {
  if (!data.length || data.every((x) => x.total === 0))
    return (
      <p className="py-12 text-center text-sm text-slate-500">
        Nenhum dado para representar neste gráfico.
      </p>
    );
  const shown = data.slice(0, 10);
  return (
    <div role="img" aria-label={label} className="h-80 min-w-0">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 320, height: 320 }}
        minWidth={0}
      >
        <BarChart
          data={shown}
          layout="vertical"
          margin={{ left: 0, right: 28, top: 8, bottom: 4 }}
        >
          <CartesianGrid
            horizontal={false}
            strokeDasharray="3 3"
            stroke="#cbd5e1"
          />
          <XAxis type="number" allowDecimals={false} fontSize={11} />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tickLine={false}
            axisLine={false}
            fontSize={11}
            tickFormatter={(value) =>
              String(value).length > 23
                ? `${String(value).slice(0, 23)}…`
                : String(value)
            }
          />
          <Tooltip
            contentStyle={{ borderRadius: 12, color: "#0f172a" }}
            formatter={(value) => [value, "Solicitações"]}
          />
          <Bar
            dataKey="total"
            isAnimationActive={false}
            fill="#059669"
            radius={[0, 6, 6, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
export function ReportMonthlyChart({
  data,
}: {
  data: ManagementReport["monthly"];
}) {
  return (
    <div
      role="img"
      aria-label="Evolução mensal de recebidas e conclusões aprovadas, com comparação anterior"
      className="h-80 min-w-0"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 320, height: 320 }}
        minWidth={0}
      >
        <LineChart
          data={data}
          margin={{ left: 0, right: 20, top: 15, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
          <XAxis dataKey="month" fontSize={11} />
          <YAxis allowDecimals={false} width={38} fontSize={11} />
          <Tooltip contentStyle={{ borderRadius: 12, color: "#0f172a" }} />
          <Line
            type="linear"
            isAnimationActive={false}
            dataKey="received"
            name="Recebidas"
            stroke="#059669"
            strokeWidth={3}
          />
          <Line
            type="linear"
            isAnimationActive={false}
            dataKey="completed"
            name="Conclusões aprovadas"
            stroke="#2563eb"
            strokeWidth={3}
          />
          <Line
            type="linear"
            isAnimationActive={false}
            dataKey="previousReceived"
            name="Recebidas anteriores alinhadas"
            stroke="#94a3b8"
            strokeDasharray="5 5"
          />
        </LineChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap justify-center gap-x-4 text-xs text-slate-500">
        <span className="text-emerald-600">● Recebidas</span>
        <span className="text-blue-600">● Conclusões aprovadas</span>
        <span>◌ Recebidas anteriores alinhadas</span>
      </div>
    </div>
  );
}
