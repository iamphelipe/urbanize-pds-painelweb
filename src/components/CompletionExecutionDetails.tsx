"use client";
import type { ServiceRequestCompletion } from "@/types/serviceRequest";
import { ThirdPartyServiceHistory } from "./ThirdPartyServiceHistory";
import { useAuthStore } from "@/store/authStore";

const labels = {
  SECRETARY: "Execução pelo secretário",
  THIRD_PARTY: "Execução por terceiro",
  SECRETARY_AND_THIRD_PARTY: "Execução pelo secretário em conjunto com terceiro",
  EXECUTOR: "Execução pela equipe",
};

export function CompletionExecutionDetails({ completion }: { completion: ServiceRequestCompletion }) {
  const role = useAuthStore((state) => state.user?.role);
  if (completion.approvalMethod !== "SECRETARY_DECLARATION") return null;
  const thirdParty = completion.executionSnapshot?.thirdParty;
  const author = completion.executionSnapshot?.declaredBy?.name ?? completion.submittedBy?.name ?? completion.responsibleSecretary?.name;
  return <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm">
    <p className="font-bold text-emerald-900">{labels[completion.origin ?? "SECRETARY"]}</p>
    {completion.performedAt && <p className="mt-2 text-slate-700">Serviço realizado em {new Date(completion.performedAt).toLocaleString("pt-BR")}.</p>}
    {thirdParty && <p className="mt-2 text-slate-700"><strong>Empresa ou profissional:</strong> {thirdParty.name}</p>}
    {thirdParty?.document && (role === "MANAGER" || role === "DEPARTMENT_MANAGER") &&
      <p className="mt-1 text-slate-700"><strong>Documento:</strong> {thirdParty.document}</p>}
    {completion.externalReference && <p className="mt-1 text-slate-700"><strong>Referência:</strong> {completion.externalReference}</p>}
    <p className="mt-3 text-emerald-900"><strong>Conclusão declarada por {author ?? "secretário responsável"}.</strong> Aprovada automaticamente pelo sistema, sob responsabilidade do secretário.</p>
    {completion.reviewedAt && <p className="mt-1 text-xs text-slate-600">Aprovação automática em {new Date(completion.reviewedAt).toLocaleString("pt-BR")}.</p>}
    {completion.thirdPartyProviderId && (role === "MANAGER" || role === "DEPARTMENT_MANAGER") &&
      <ThirdPartyServiceHistory providerId={completion.thirdPartyProviderId} />}
  </div>;
}
