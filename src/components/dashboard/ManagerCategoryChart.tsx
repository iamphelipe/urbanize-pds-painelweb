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

interface ManagerCategoryChartProps {
  categories: Array<{
    categoryName: string;
    total: number;
  }>;
}

export function ManagerCategoryChart({
  categories,
}: ManagerCategoryChartProps) {
  const data = categories
    .map((category) => ({
      name: category.categoryName,
      total: category.total,
    }))
    .sort((left, right) => right.total - left.total);

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Solicitações por categoria
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Categorias mais registradas na prefeitura
          </p>
        </div>

        <span className="w-fit rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
          Categorias
        </span>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 10, left: 0, bottom: 10 }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />

            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              fontSize={12}
              interval={0}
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

            <Bar dataKey="total" fill="#047857" radius={[12, 12, 0, 0]}>
              <LabelList dataKey="total" position="top" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
