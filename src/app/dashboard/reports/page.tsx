"use client";
import { useState, type ReactNode, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Filter,
  RefreshCw,
  Info,
} from "lucide-react";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import {
  ReportBarChart,
  ReportMonthlyChart,
} from "@/components/reports/ReportCharts";
import { useAuthStore } from "@/store/authStore";
import {
  getServiceRequestStatusLabel,
  serviceRequestStatusLabels,
} from "@/lib/serviceRequestStatus";
import {
  reportFilterError,
  reportPreset,
  reportQuery,
  reportToday,
  reportVariation,
} from "@/lib/managementReportFilters";
import {
  downloadManagementReport,
  getManagementReport,
  getReportOptions,
} from "@/services/managementReportService";
import type {
  ManagementReport,
  ReportFilters,
  ReportOpenRequest,
} from "@/types/managementReports";

const reports = [
  ["overview", "Visão geral"],
  ["departments", "Secretarias"],
  ["categories", "Serviços"],
  ["regions", "Regiões"],
  ["timing", "Tempo de atendimento"],
  ["executors", "Executores"],
  ["monthly", "Evolução mensal"],
  ["backlog", "Pendências"],
] as const;
type Kind = (typeof reports)[number][0];
const priorities: Record<string, string> = {
  LOW: "Baixa",
  NORMAL: "Normal",
  HIGH: "Alta",
  URGENT: "Urgente",
};
const card =
  "rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6";
const input =
  "min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-green-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200";
const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
const n = (value: number | null) =>
  value === null
    ? "Sem dados"
    : value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const hours = (value: number | null) =>
  value === null ? "Sem dados" : `${n(value)} h`;
const day = (value: string) => value.split("-").reverse().join("/");
const date = (value: string) =>
  new Date(value).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
function Note({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
      <Info size={16} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className={card}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}
function Table({
  headers,
  rows,
  empty = "Nenhum dado para os filtros selecionados.",
}: {
  headers: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  if (!rows.length)
    return <p className="py-8 text-center text-sm text-slate-500">{empty}</p>;
  return (
    <div
      className="max-h-[540px] overflow-auto rounded-2xl border border-slate-200 dark:border-slate-700"
      tabIndex={0}
      aria-label="Tabela do relatório; role para ver todas as colunas"
    >
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-200">
          <tr>
            {headers.map((header, i) => (
              <th
                key={i}
                scope="col"
                className="px-4 py-3 text-xs font-semibold"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row, i) => (
            <tr
              key={i}
              className="text-slate-700 hover:bg-green-50/40 dark:text-slate-300 dark:hover:bg-slate-800/40"
            >
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Metric({
  title,
  value,
  detail,
}: {
  title: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className={card}>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
        {title}
      </p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
        {value}
      </p>
      {detail && (
        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {detail}
        </p>
      )}
    </div>
  );
}
function OpenTable({ requests }: { requests: ReportOpenRequest[] }) {
  return (
    <Table
      headers={[
        "Solicitação",
        "Serviço",
        "Secretaria",
        "Região / bairro",
        "Status",
        "Prioridade",
        "Criada em",
        "Dias aberta",
      ]}
      rows={requests.map((x) => [
        <a
          key={x.id}
          href={`/dashboard/requests/${x.id}`}
          className="font-semibold text-green-700 underline dark:text-green-400"
        >
          {x.id.slice(0, 8)}
        </a>,
        x.category,
        x.department,
        x.region,
        getServiceRequestStatusLabel(x.status),
        priorities[x.priority],
        date(x.createdAt),
        n(x.ageDays),
      ])}
    />
  );
}
function ReportContent({ r, kind }: { r: ManagementReport; kind: Kind }) {
  const deptRows = r.departments.map((x) => [
    x.name,
    n(x.total),
    n(x.completed),
    n(x.inProgress),
    n(x.pending),
    n(x.awaitingValidation),
    `${n(x.resolutionRate)}%`,
    hours(x.averageHours),
    n(x.durationSamples),
  ]);
  if (kind === "overview")
    return (
      <Section
        title="Solicitações por status"
        description="Status atual das solicitações criadas no período."
      >
        <ReportBarChart
          label="Solicitações por status"
          data={Object.entries(serviceRequestStatusLabels).map(
            ([status, name]) => ({
              name,
              total: r.statuses.find((x) => x.status === status)?.total ?? 0,
            }),
          )}
        />
        <Table
          headers={["Status", "Selecionado", "Anterior"]}
          rows={Object.entries(serviceRequestStatusLabels).map(
            ([status, label]) => [
              label,
              n(r.statuses.find((x) => x.status === status)?.total ?? 0),
              n(
                r.statuses.find((x) => x.status === status)?.previousTotal ?? 0,
              ),
            ],
          )}
        />
        <Note>
          Resolução = concluídas da coorte ÷ recebidas, incluindo canceladas no
          denominador. Coortes de períodos diferentes têm idades diferentes; a
          comparação de status não mede, por si só, melhora de produtividade.
        </Note>
      </Section>
    );
  if (kind === "departments")
    return (
      <Section
        title="Desempenho das secretarias"
        description="Volume de demandas e conclusão dos serviços municipais."
      >
        <ReportBarChart
          label="Solicitações recebidas por secretaria"
          data={r.departments.map((x) => ({ name: x.name, total: x.total }))}
        />
        <Table
          headers={[
            "Secretaria",
            "Recebidas",
            "Concluídas",
            "Em andamento",
            "Pendentes",
            "Validação",
            "Resolução",
            "Média de atendimento",
            "Amostra",
          ]}
          rows={deptRows}
        />
        <Note>
          Contagens usam a coorte criada no período. Tempo de atendimento
          considera criação até aprovação das solicitações concluídas no
          intervalo, inclusive as recebidas antes dele. Sem secretaria significa
          que a demanda ainda não tem secretaria responsável.
        </Note>
      </Section>
    );
  if (kind === "categories")
    return (
      <Section
        title="Serviços mais solicitados"
        description="Categorias registradas nas solicitações, preservando seus nomes históricos."
      >
        <ReportBarChart
          label="Ranking das categorias mais solicitadas"
          data={r.categories
            .filter((x) => x.total > 0)
            .map((x) => ({ name: x.name, total: x.total }))}
        />
        <Table
          headers={[
            "Categoria",
            "Recebidas",
            "Participação",
            "Anterior",
            "Crescimento",
          ]}
          rows={r.categories.map((x) => [
            x.name,
            n(x.total),
            `${n(x.share)}%`,
            n(x.previousTotal),
            x.growth === null
              ? x.total > 0
                ? "Sem base anterior"
                : "—"
              : `${x.growth > 0 ? "+" : ""}${n(x.growth)}%`,
          ])}
        />
        <Note>
          Crescimento compara a mesma quantidade de dias. Sem demandas
          anteriores, não há uma taxa percentual válida.
        </Note>
        <div>
          <h3 className="mb-3 text-sm font-bold">
            Maiores crescimentos com base anterior
          </h3>
          <Table
            headers={["Categoria", "Crescimento", "Recebidas"]}
            rows={[...r.categories]
              .filter((x) => x.growth !== null && x.growth > 0)
              .sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0))
              .slice(0, 5)
              .map((x) => [x.name, `+${n(x.growth)}%`, n(x.total)])}
          />
        </div>
      </Section>
    );
  if (kind === "regions")
    return (
      <Section
        title="Solicitações por região"
        description="Onde estão concentradas as demandas recebidas."
      >
        <ReportBarChart
          label="Concentração de demandas por região ou bairro"
          data={r.regions.map((x) => ({ name: x.name, total: x.total }))}
        />
        <Table
          headers={["Região / bairro", "Recebidas", "Serviços mais frequentes"]}
          rows={r.regions.map((x) => [
            x.name,
            n(x.total),
            x.categories
              .slice(0, 3)
              .map((c) => `${c.name} (${c.total})`)
              .join(" • "),
          ])}
        />
        <Note>
          Usamos a região cadastrada na solicitação. Quando não há região,
          usamos o bairro informado. Regiões podem abranger vários bairros.
          Dados ausentes aparecem como “Localidade não informada”.
        </Note>
      </Section>
    );
  if (kind === "timing")
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            title="Média até aprovação"
            value={hours(r.timing.averageHours)}
            detail={`${r.timing.completionSamples} amostras • anterior: ${hours(r.timing.previousAverageHours)}`}
          />
          <Metric
            title="Mediana até aprovação"
            value={hours(r.timing.medianHours)}
            detail={`Anterior: ${hours(r.timing.previousMedianHours)}`}
          />
          <Metric
            title="Execução do serviço"
            value={hours(r.timing.averageExecutionHours)}
            detail={`${r.timing.executionSamples} serviços com início e fim registrados`}
          />
          <Metric
            title="Espera por validação"
            value={hours(r.timing.averageValidationHours)}
            detail={`${r.timing.validationSamples} conclusões com aprovação manual`}
          />
        </div>
        <Section title="Tempo por secretaria">
          <Table
            headers={["Secretaria", "Média até aprovação", "Amostra"]}
            rows={r.departments.map((x) => [
              x.name,
              hours(x.averageHours),
              n(x.durationSamples),
            ])}
          />
          <Note>
            Tempos usam conclusões aprovadas no intervalo. Atendimento vai da
            criação à aprovação final; execução vai do último início registrado
            à realização ou submissão. A declaração automática do secretário não
            entra na espera por validação manual.{" "}
            {r.timing.missingCompletionDates > 0 &&
              `${r.timing.missingCompletionDates} concluídas da coorte não possuem data final suficiente.`}
          </Note>
        </Section>
        <Section
          title="Solicitações abertas há mais tempo"
          description={`${r.summary.open} abertas entre as criadas no período. Lista das 25 mais antigas; antiguidade até a emissão.`}
        >
          <OpenTable requests={r.oldestOpen} />
        </Section>
      </div>
    );
  if (kind === "executors")
    return (
      <Section
        title="Participação dos executores"
        description="Atribuições atuais e serviços da coorte criada no período."
      >
        <Note>
          Um serviço em equipe aparece para cada executor atribuído. O tempo
          individual exige um único executor atribuído, autor da conclusão
          aprovada, e início registrado. Serviços compartilhados e histórico
          insuficiente não geram média individual. Estes dados não constituem um
          ranking de eficiência.
        </Note>
        <Table
          headers={[
            "Executor",
            "Secretaria atual",
            "Atribuídas",
            "Concluídas em equipe",
            "Em andamento",
            "Conclusões submetidas",
            "Média individual de execução",
            "Amostra",
          ]}
          rows={r.executors.map((x) => [
            x.name,
            x.department,
            n(x.assigned),
            n(x.completed),
            n(x.inProgress),
            n(x.submitted),
            hours(x.averageExecutionHours),
            n(x.executionSamples),
          ])}
        />
      </Section>
    );
  if (kind === "monthly")
    return (
      <Section
        title="Evolução mensal"
        description="Entradas e conclusões aprovadas nos meses abrangidos pelo período."
      >
        <ReportMonthlyChart data={r.monthly} />
        <Table
          headers={[
            "Mês",
            "Recebidas",
            "Conclusões aprovadas",
            "Recebidas anteriores alinhadas",
            "Conclusões anteriores alinhadas",
          ]}
          rows={r.monthly.map((x) => [
            x.month,
            n(x.received),
            n(x.completed),
            n(x.previousReceived),
            n(x.previousCompleted),
          ])}
        />
        <Note>
          Meses nas bordas podem ser parciais. Para comparar janelas iguais,
          datas do período anterior são deslocadas pelo número de dias do
          período selecionado. A série anterior alinhada não representa o mês
          civil anterior. Conclusões podem ser de demandas recebidas antes do
          período.
        </Note>
      </Section>
    );
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Metric
          title="Ainda abertas da coorte"
          value={n(r.summary.open)}
          detail="Inclui atendimento em andamento e espera por validação"
        />
        <Metric
          title="Alta prioridade ou urgentes"
          value={n(r.urgentOpenTotal)}
          detail="Demandas abertas entre as criadas no período"
        />
      </div>
      <Section title="Distribuição das pendências">
        <ReportBarChart
          label="Demandas abertas por nível de prioridade"
          data={Object.entries(priorities).map(([priority, name]) => ({
            name,
            total:
              r.priorities.find((x) => x.priority === priority)?.total ?? 0,
          }))}
        />
        <Table
          headers={[
            "Secretaria",
            "Abertas",
            "Pendentes",
            "Em andamento",
            "Aguardando validação",
          ]}
          rows={r.departments.map((x) => [
            x.name,
            n(x.open),
            n(x.pending),
            n(x.inProgress),
            n(x.awaitingValidation),
          ])}
        />
        <Note>
          Abertas excluem concluídas e canceladas. Nenhum prazo de SLA é
          presumido.
        </Note>
      </Section>
      <Section
        title="Alta prioridade e urgentes"
        description="Até 25 demandas, com urgentes primeiro e mais antigas em seguida."
      >
        <OpenTable requests={r.urgentOpen} />
      </Section>
      <Section
        title="Abertas há mais tempo"
        description="Até 25 demandas entre as criadas no período, ordenadas por antiguidade."
      >
        <OpenTable requests={r.oldestOpen} />
      </Section>
    </div>
  );
}
export default function ReportsPage() {
  const user = useAuthStore((s) => s.user);
  const [filters, setFilters] = useState<ReportFilters>(() => reportPreset(30));
  const [draft, setDraft] = useState<ReportFilters>(() => reportPreset(30));
  const [preset, setPreset] = useState("30");
  const [kind, setKind] = useState<Kind>("overview");
  const [formError, setFormError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);
  const allowed = user?.role === "MANAGER";
  const options = useQuery({
    queryKey: ["management-report-options", user?.id],
    queryFn: ({ signal }) => getReportOptions(signal),
    enabled: allowed,
    staleTime: 60000,
    retry: 1,
  });
  const query = useQuery({
    queryKey: ["management-reports", user?.id, filters],
    queryFn: ({ signal }) => getManagementReport(filters, signal),
    enabled: allowed,
    staleTime: 30000,
    retry: 1,
  });
  const dirty = reportQuery(draft) !== reportQuery(filters);
  function change(key: keyof ReportFilters, value: string) {
    setDraft((prev) => ({
      ...prev,
      [key]: value || undefined,
      ...(key === "departmentId" ? { categoryId: undefined } : {}),
    }));
    setFormError(null);
  }
  function apply(event: FormEvent) {
    event.preventDefault();
    const error = reportFilterError(draft);
    setFormError(error);
    if (!error) {
      setFilters({ ...draft });
      setExportError(null);
    }
  }
  async function exportFile(format: "pdf" | "xlsx") {
    setExportError(null);
    setExporting(format);
    try {
      await downloadManagementReport(filters, kind, format);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Erro ao exportar",
      );
    } finally {
      setExporting(null);
    }
  }
  if (!user)
    return (
      <div className="p-10">
        <LoadingSpinner label="Carregando perfil" />
      </div>
    );
  if (!allowed)
    return (
      <div className={card}>
        Relatórios disponíveis apenas para gestores municipais.
      </div>
    );
  const r = query.data;
  const compare = (current: number, previous: number) => {
    const variation = reportVariation(current, previous);
    return variation === null
      ? `Anterior: ${n(previous)} • sem base para variação percentual`
      : `${variation > 0 ? "+" : ""}${n(variation)}% vs. anterior (${n(previous)})`;
  };
  return (
    <div className="space-y-6 text-slate-800 dark:text-slate-100">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-green-700 dark:text-green-400">
            <BarChart3 size={16} />
            Gestão municipal
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Relatórios Gerenciais
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {r
              ? `${r.municipality.name} • ${r.municipality.state}`
              : "Indicadores para acompanhar os serviços da prefeitura"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportFile("pdf")}
            disabled={!r || query.isFetching || query.isError || !!exporting}
            className={`${btn} bg-green-700 text-white hover:bg-green-800`}
          >
            <Download size={16} />
            {exporting === "pdf" ? "Gerando PDF…" : "Exportar PDF"}
          </button>
          <button
            type="button"
            onClick={() => exportFile("xlsx")}
            disabled={!r || query.isFetching || query.isError || !!exporting}
            className={`${btn} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200`}
          >
            <FileSpreadsheet size={16} />
            {exporting === "xlsx" ? "Gerando Excel…" : "Exportar Excel"}
          </button>
        </div>
      </header>
      <form onSubmit={apply} className={card}>
        <div className="mb-4 flex items-center gap-2 text-sm font-bold">
          <Filter size={16} />
          Filtros do relatório
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-1.5 text-sm">
            <span>Período</span>
            <select
              className={input}
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value);
                if (e.target.value !== "custom") {
                  const p = reportPreset(Number(e.target.value));
                  setDraft((prev) => ({ ...prev, ...p }));
                }
              }}
            >
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
              <option value="custom">Personalizado</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Data inicial</span>
            <input
              className={input}
              type="date"
              min="2020-01-01"
              max={reportToday()}
              required
              value={draft.startDate}
              onChange={(e) => {
                setPreset("custom");
                change("startDate", e.target.value);
              }}
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Data final</span>
            <input
              className={input}
              type="date"
              min="2020-01-01"
              max={reportToday()}
              required
              value={draft.endDate}
              onChange={(e) => {
                setPreset("custom");
                change("endDate", e.target.value);
              }}
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Secretaria</span>
            <select
              className={input}
              value={draft.departmentId ?? ""}
              disabled={!options.data}
              onChange={(e) => change("departmentId", e.target.value)}
            >
              <option value="">Todas as secretarias</option>
              {options.data?.departments.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Categoria</span>
            <select
              className={input}
              value={draft.categoryId ?? ""}
              disabled={!options.data}
              onChange={(e) => change("categoryId", e.target.value)}
            >
              <option value="">Todas as categorias</option>
              {options.data?.categories
                .filter(
                  (x) =>
                    !draft.departmentId ||
                    x.departmentId === draft.departmentId,
                )
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Status atual</span>
            <select
              className={input}
              value={draft.status ?? ""}
              onChange={(e) => change("status", e.target.value)}
            >
              <option value="">Todos os status</option>
              {Object.entries(serviceRequestStatusLabels).map(
                ([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Prioridade</span>
            <select
              className={input}
              value={draft.priority ?? ""}
              onChange={(e) => change("priority", e.target.value)}
            >
              <option value="">Todas as prioridades</option>
              {Object.entries(priorities).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Região cadastrada</span>
            <select
              className={input}
              value={draft.regionId ?? ""}
              disabled={!options.data?.regions.length}
              onChange={(e) => change("regionId", e.target.value)}
            >
              <option value="">
                {options.data && !options.data.regions.length
                  ? "Nenhuma região cadastrada"
                  : "Todas as regiões"}
              </option>
              {options.data?.regions.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span>Bairro informado</span>
            <select
              className={input}
              value={draft.district ?? ""}
              disabled={!options.data?.districts.length}
              onChange={(e) => change("district", e.target.value)}
            >
              <option value="">Todos os bairros</option>
              {options.data?.districts.map((x) => (
                <option key={x.name} value={x.name}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={query.isFetching}
            className={`${btn} bg-green-700 text-white hover:bg-green-800`}
          >
            {query.isFetching ? "Carregando…" : "Aplicar filtros"}
          </button>
          <button
            type="button"
            className={`${btn} text-slate-600 dark:text-slate-300`}
            onClick={() => {
              const p = reportPreset(30);
              setDraft(p);
              setFilters(p);
              setPreset("30");
              setFormError(null);
            }}
          >
            Limpar filtros
          </button>
          {dirty && (
            <span className="text-xs text-amber-700 dark:text-amber-400">
              Há alterações nos filtros. Aplique para atualizar os dados e as
              exportações.
            </span>
          )}
        </div>
        {formError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {formError}
          </p>
        )}
        {options.isError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {options.error.message}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => options.refetch()}
            >
              Tentar carregar filtros novamente
            </button>
          </p>
        )}
      </form>
      {exportError && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300"
        >
          {exportError}
        </p>
      )}
      {query.isError ? (
        <div role="alert" className={card}>
          <p>{query.error.message}</p>
          <button
            onClick={() => query.refetch()}
            className={`${btn} mt-3 bg-green-700 text-white`}
          >
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      ) : query.isPending ? (
        <div className={`${card} flex min-h-48 items-center justify-center`}>
          <LoadingSpinner label="Calculando relatórios" />
        </div>
      ) : (
        r && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <p>
                Exibindo {day(filters.startDate)} a {day(filters.endDate)} •
                comparação: {date(r.period.previousStart)} a{" "}
                {date(
                  new Date(
                    Date.parse(r.period.previousEndExclusive) - 1,
                  ).toISOString(),
                )}
              </p>
              <p>
                Emitido em{" "}
                {new Date(r.generatedAt).toLocaleString("pt-BR", {
                  timeZone: "America/Sao_Paulo",
                })}
                {query.isFetching ? " • Atualizando…" : ""}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                title="Solicitações recebidas"
                value={n(r.summary.received)}
                detail={compare(r.summary.received, r.previous.received)}
              />
              <Metric
                title="Concluídas da coorte"
                value={n(r.summary.completed)}
                detail={compare(r.summary.completed, r.previous.completed)}
              />
              <Metric
                title="Percentual de resolução"
                value={`${n(r.summary.resolutionRate)}%`}
                detail={`${n(r.summary.resolutionRate - r.previous.resolutionRate)} pontos percentuais vs. coorte anterior`}
              />
              <Metric
                title="Conclusões no intervalo"
                value={n(r.summary.completedInPeriod)}
                detail={compare(
                  r.summary.completedInPeriod,
                  r.previous.completedInPeriod,
                )}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Metric
                title="Em andamento da coorte"
                value={n(r.summary.inProgress)}
              />
              <Metric
                title="Pendente de atendimento"
                value={n(r.summary.pending)}
              />
              <Metric
                title="Aguardando validação"
                value={n(r.summary.awaitingValidation)}
              />
            </div>
            <Note>
              Recebidas e contagens de status usam solicitações criadas no
              período, com o estado atual. Conclusões no intervalo e tempos usam
              a data de aprovação final, incluindo demandas recebidas antes. Os
              filtros de secretaria, categoria, status, prioridade, região e
              bairro valem para todos os relatórios e arquivos.
            </Note>
            {r.summary.received === 0 && (
              <p
                role="status"
                className="rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500"
              >
                Nenhuma solicitação foi criada neste período com os filtros
                selecionados. Ainda pode haver conclusões no intervalo de
                solicitações recebidas anteriormente.
              </p>
            )}
            <nav
              aria-label="Selecionar relatório"
              className="flex flex-wrap gap-2"
            >
              {reports.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={kind === key}
                  onClick={() => {
                    setKind(key);
                    setExportError(null);
                  }}
                  className={`${btn} ${kind === key ? "bg-green-700 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-green-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"}`}
                >
                  {label}
                </button>
              ))}
            </nav>
            <ReportContent r={r} kind={kind} />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Os botões PDF e Excel exportam o relatório selecionado. Gráficos
              exibem até 10 grupos; as tabelas e exportações preservam todos os
              grupos disponíveis.
            </p>
          </>
        )
      )}
    </div>
  );
}
