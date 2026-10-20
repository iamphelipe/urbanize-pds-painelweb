"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getThirdPartyHistory } from "@/services/serviceRequestService";

export function ThirdPartyServiceHistory({ providerId }: { providerId: string }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["third-party-history", providerId],
    queryFn: () => getThirdPartyHistory(providerId),
    enabled: open,
  });
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="text-sm font-semibold text-emerald-700 underline underline-offset-4">
        {open ? "Ocultar histórico do terceiro" : "Ver histórico do terceiro"}
      </button>
      {open && <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-3 text-xs text-slate-500">Até 100 serviços mais recentes no seu âmbito de acesso.</p>
        {isLoading && <p role="status" className="text-sm">Carregando histórico…</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error.message}</p>}
        {data?.length === 0 && <p className="text-sm text-slate-500">Nenhum serviço registrado.</p>}
        <ul className="space-y-3">
          {data?.map((item) => <li key={item.id} className="border-b border-slate-100 pb-3 text-sm last:border-0">
            <Link href={`/dashboard/requests/${item.serviceRequest.id}`} className="font-semibold text-emerald-700 underline">
              {item.serviceRequest.categoryName} · {item.serviceRequest.id.slice(0, 8)}
            </Link>
            <p className="mt-1 text-slate-500">{item.serviceRequest.department?.name} · {new Date(item.performedAt ?? item.createdAt).toLocaleString("pt-BR")}</p>
            <p className="mt-1 whitespace-pre-wrap text-slate-700">{item.note}</p>
            {item.externalReference && <p className="mt-1 text-xs text-slate-500">Referência: {item.externalReference}</p>}
          </li>)}
        </ul>
      </div>}
    </div>
  );
}
