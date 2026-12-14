"use client";

import Link from "next/link";
import {
  getServiceRequestStatusLabel,
  getServiceRequestStatusStyle,
} from "@/lib/serviceRequestStatus";

interface ManagerLatestRequestsProps {
  scopeDescription?: string;
  requests: {
    id: string;
    categoryId: string | null;
    categoryName: string;
    district: string;
    status: string;
    createdAt: string;
  }[];
}

export function ManagerLatestRequests({
  requests,
  scopeDescription = "Solicitações mais recentes registradas no município",
}: ManagerLatestRequestsProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Últimas solicitações
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {scopeDescription}
          </p>
        </div>

        <span className="w-fit rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
          Recentes
        </span>
      </div>

      {requests.length === 0 ? (
        <p className="text-sm text-slate-500">
          Nenhuma solicitação encontrada.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="pb-3 font-semibold">Categoria</th>
                <th className="pb-3 font-semibold">Bairro</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold">Data</th>
                <th className="pb-3 font-semibold text-right">Ação</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {requests.map((request) => (
                <tr key={request.id} className="transition hover:bg-slate-50">
                  <td className="py-4 font-medium text-slate-800">
                    {request.categoryName || "Sem categoria"}
                  </td>

                  <td className="py-4 text-slate-600">{request.district}</td>

                  <td className="py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getServiceRequestStatusStyle(
                        request.status,
                      )}`}
                    >
                      {getServiceRequestStatusLabel(request.status)}
                    </span>
                  </td>

                  <td className="py-4 text-slate-500">
                    {new Date(request.createdAt).toLocaleDateString("pt-BR")}
                  </td>

                  <td className="py-4 text-right">
                    <Link
                      href={`/dashboard/requests/${request.id}`}
                      className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      Ver detalhes
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
