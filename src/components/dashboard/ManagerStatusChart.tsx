"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ManagerStatusChartProps {
  receivedRequests: number;
  inProgressRequests: number;
  completedRequests: number;
  canceledRequests: number;
}

export function ManagerStatusChart({
  receivedRequests,
  inProgressRequests,
  completedRequests,
  canceledRequests,
}: ManagerStatusChartProps) {
  const data = [
    {
      name: "Recebidas",
      total: receivedRequests,
    },
    {
      name: "Em andamento",
      total: inProgressRequests,
    },
    {
      name: "Concluídas",
      total: completedRequests,
    },
    {
      name: "Canceladas",
      total: canceledRequests,
    },
  ];

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Solicitações por status
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Visão geral das solicitações da prefeitura
          </p>
        </div>

        <span className="w-fit rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
          Painel do gestor
        </span>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              fontSize={12}
            />

            <YAxis tickLine={false} axisLine={false} fontSize={12} />

            <Tooltip
              cursor={{ fill: "rgba(5, 150, 105, 0.08)" }}
              formatter={(value) => [value, "Solicitações"]}
              contentStyle={{
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 10px 25px rgba(15, 23, 42, 0.12)",
              }}
              labelStyle={{
                fontWeight: 700,
                color: "#0f172a",
              }}
            />

            <Bar dataKey="total" fill="#059669" radius={[12, 12, 0, 0]}>
              <LabelList dataKey="total" position="top" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
