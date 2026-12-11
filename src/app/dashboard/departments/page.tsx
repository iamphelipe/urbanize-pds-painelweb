"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { ArrowLeft, Folder, FolderOpen } from "lucide-react";
import { DepartmentManagerModal } from "@/components/DepartmentManagerModal";
import {
  createDepartmentManager,
  type CreateDepartmentManagerData,
} from "@/services/departmentManagerService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ConfirmModal } from "@/components/ConfirmModal";
import { DepartmentModal } from "@/components/DepartmentModal";
import {
  createDepartment,
  listDepartments,
  updateDepartment,
  updateDepartmentStatus,
} from "@/services/departmentService";

import { useAuthStore } from "@/store/authStore";
import { listMunicipalities } from "@/services/municipalityService";
import { CreateExecutorModal } from "@/components/CreateExecutorModal";
import type { Municipality } from "@/types/municipality";
import type { Department, DepartmentCategoryInput } from "@/types/department";

type DepartmentStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function DepartmentsPage() {
  const queryClient = useQueryClient();
  const actor = useAuthStore((state) => state.user);
  const isAdmin = actor?.role === "ADMIN";
  const [municipality, setMunicipality] = useState<Municipality | null>(null);
  const [municipalityInput, setMunicipalityInput] = useState("");
  const [municipalitySearch, setMunicipalitySearch] = useState("");
  const [municipalityPage, setMunicipalityPage] = useState(1);
  const [executorDepartmentId, setExecutorDepartmentId] = useState<string | null>(null);
  const atFolderList = isAdmin && !municipality;
  const municipalities = useQuery({
    queryKey: ["department-municipalities", actor?.id, municipalitySearch, municipalityPage],
    enabled: atFolderList,
    queryFn: () => listMunicipalities({ limit: 18, page: municipalityPage, search: municipalitySearch }),
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] =
    useState<Department | null>(null);
  const [managerDepartment, setManagerDepartment] = useState<Department | null>(
    null,
  );

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<DepartmentStatusFilter>("ALL");
  const [page, setPage] = useState(1);

  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: "",
    description: "",
    confirmText: "Confirmar",
    onConfirm: () => {},
  });

  function showSuccess(message: string) {
    setErrorMessage("");
    setSuccessMessage(message);

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  }

  const { data, isLoading, isError } = useQuery({
    queryKey: ["departments", actor?.id, search, page, status, municipality?.id],
    enabled: Boolean(actor && !atFolderList),
    queryFn: () =>
      listDepartments({
        page,
        municipalityId: isAdmin ? municipality?.id : undefined,
        limit: 10,
        search,
        isActive: status === "ALL" ? undefined : status === "ACTIVE",
      }),
  });

  const departments = data?.departments ?? [];
  const pagination = data?.pagination;

  const createDepartmentMutation = useMutation({
    mutationFn: createDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["departments"],
      });

      showSuccess("Secretaria cadastrada com sucesso!");
      setModalOpen(false);
    },
  });

  const updateDepartmentMutation = useMutation({
    mutationFn: ({
      departmentId,
      name,
      description,
      categories,
    }: {
      departmentId: string;
      name: string;
      description: string | null;
      categories: DepartmentCategoryInput[];
    }) =>
      updateDepartment(departmentId, {
        name,
        description,
        categories,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["departments"],
      });

      showSuccess("Secretaria atualizada com sucesso!");
      setModalOpen(false);
      setSelectedDepartment(null);
    },
  });

  const createDepartmentManagerMutation = useMutation({
    mutationFn: ({
      departmentId,
      data,
    }: {
      departmentId: string;
      data: CreateDepartmentManagerData;
    }) => createDepartmentManager(departmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["departments"],
      });

      showSuccess("Responsável cadastrado com sucesso!");
      setManagerDepartment(null);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({
      departmentId,
      isActive,
    }: {
      departmentId: string;
      isActive: boolean;
    }) => updateDepartmentStatus(departmentId, isActive),
    onSuccess: (_department, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["departments"],
      });

      showSuccess(
        variables.isActive
          ? "Secretaria ativada com sucesso!"
          : "Secretaria inativada com sucesso!",
      );

      setConfirmModal((previous) => ({
        ...previous,
        open: false,
      }));
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Erro ao atualizar o status da secretaria.",
      );

      setConfirmModal((previous) => ({
        ...previous,
        open: false,
      }));
    },
  });

  function openFolder(folder: Municipality | null) {
    setMunicipality(folder);
    setPage(1);
    setSearch("");
    setSearchInput("");
    setStatus("ALL");
    setErrorMessage("");
    setSuccessMessage("");
  }

  function confirmStatus(department: Department) {
    const isActive = !department.isActive;
    setErrorMessage("");
    setConfirmModal({
      open: true,
      title: isActive ? "Ativar secretaria" : "Inativar secretaria",
      description: `Deseja ${isActive ? "ativar" : "inativar"} a secretaria ${department.name}? Essa alteração encerrará as sessões dos usuários vinculados.`,
      confirmText: isActive ? "Ativar" : "Inativar",
      onConfirm: () => updateStatusMutation.mutate({ departmentId: department.id, isActive }),
    });
  }

  return (
    <>
      {executorDepartmentId && (
        <CreateExecutorModal key={executorDepartmentId} departmentId={executorDepartmentId} isOpen onClose={() => {
          setExecutorDepartmentId(null);
          void queryClient.invalidateQueries({ queryKey: ["departments"] });
        }} />
      )}
      <DepartmentModal
        open={modalOpen}
        department={selectedDepartment}
        loading={
          createDepartmentMutation.isPending ||
          updateDepartmentMutation.isPending
        }
        onClose={() => {
          setModalOpen(false);
          setSelectedDepartment(null);
        }}
        onSubmit={async (formData) => {
          if (selectedDepartment) {
            await updateDepartmentMutation.mutateAsync({
              departmentId: selectedDepartment.id,
              name: formData.name,
              description: formData.description || null,
              categories: formData.categories,
            });

            return;
          }

          await createDepartmentMutation.mutateAsync({
            ...(isAdmin && { municipalityId: municipality?.id }),
            name: formData.name,
            ...(formData.description && {
              description: formData.description,
            }),
            categories: formData.categories,
          });
        }}
      />

      <DepartmentManagerModal
        open={managerDepartment !== null}
        department={managerDepartment}
        loading={createDepartmentManagerMutation.isPending}
        onClose={() => setManagerDepartment(null)}
        onSubmit={async (data) => {
          if (!managerDepartment) return;

          await createDepartmentManagerMutation.mutateAsync({
            departmentId: managerDepartment.id,
            data,
          });
        }}
      />

      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        description={confirmModal.description}
        confirmText={confirmModal.confirmText}
        loading={updateStatusMutation.isPending}
        onConfirm={confirmModal.onConfirm}
        onClose={() =>
          setConfirmModal((previous) => ({
            ...previous,
            open: false,
          }))
        }
      />

      <main className="min-w-0 animate-[fadeIn_0.6s_ease-out]">
        <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
          <p className="text-sm font-medium text-green-100">
            Organização municipal
          </p>

          <h1 className="mt-2 text-3xl font-bold md:text-5xl">Secretarias</h1>

          <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
            Organize as secretarias responsáveis pelos serviços do seu
            município.
          </p>
        </div>

        {successMessage && (
          <div className="mt-4 animate-[fadeIn_0.3s_ease-out] rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 animate-[fadeIn_0.3s_ease-out] rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {errorMessage}
          </div>
        )}

        {atFolderList ? (
          <section className="mt-6 min-w-0 space-y-5" aria-labelledby="municipality-folders">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 id="municipality-folders" className="text-xl font-bold text-slate-800">Municípios</h2>
              <p className="mt-1 text-sm text-slate-600">Abra a pasta de um município para ver e cadastrar suas secretarias.</p>
              <form className="mt-4 flex min-w-0 flex-col gap-2 sm:flex-row" onSubmit={(event) => {
                event.preventDefault(); setMunicipalitySearch(municipalityInput.trim()); setMunicipalityPage(1);
              }}>
                <input aria-label="Buscar município" placeholder="Ex.: Aparecida de Goiânia" maxLength={120}
                  value={municipalityInput} onChange={(event) => {
                    setMunicipalityInput(event.target.value);
                    if (!event.target.value.trim()) { setMunicipalitySearch(""); setMunicipalityPage(1); }
                  }} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700 placeholder:text-slate-500" />
                <button className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800">Pesquisar município</button>
              </form>
            </div>
            {municipalities.isLoading && <LoadingSpinner label="Carregando municípios" />}
            {municipalities.isError && <p role="alert" className="text-red-700">Não foi possível carregar os municípios. <button onClick={() => void municipalities.refetch()} className="underline">Tentar novamente</button></p>}
            {municipalities.data && municipalities.data.municipalities.length === 0 && <p className="text-slate-600">Nenhum município encontrado.</p>}
            <ul className="grid min-w-0 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {municipalities.data?.municipalities.map((folder) => (
                <li key={folder.id} className="min-w-0">
                  <button type="button" onClick={() => openFolder(folder)} className="flex h-full w-full min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-800 shadow-sm hover:border-green-600">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200"><Folder aria-hidden="true" size={22} /></span>
                    <span className="min-w-0">
                      <span className="block break-words font-semibold">{folder.name} – {folder.state}</span>
                      <span className="text-sm text-slate-600">{folder.status === "ACTIVE" ? "Ver secretarias" : "Município inativo · ver secretarias"}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <ListPagination pagination={municipalities.data?.pagination} onPage={setMunicipalityPage} label="municípios" />
          </section>
        ) : (
          <section className="mt-6 min-w-0 space-y-5" aria-labelledby="department-folder-title">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              {municipality && <button type="button" onClick={() => openFolder(null)} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-green-700 dark:text-green-300">
                <ArrowLeft aria-hidden="true" size={16} /> Todos os municípios
              </button>}
              <div className="flex min-w-0 flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <h2 id="department-folder-title" className="flex items-start gap-2 break-words text-xl font-bold text-slate-800">
                    <FolderOpen aria-hidden="true" className="mt-1 shrink-0" size={21} />
                    <span className="min-w-0">{municipality ? `${municipality.name} – ${municipality.state}` : "Secretarias do município"}</span>
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{municipality?.status === "INACTIVE" ? "Município inativo. A pasta continua disponível para consulta." : "Consulte e gerencie as secretarias deste município."}</p>
                </div>
                <button type="button" disabled={municipality?.status === "INACTIVE"} onClick={() => { setSelectedDepartment(null); setModalOpen(true); }}
                  className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50">
                  Cadastrar secretaria
                </button>
              </div>
            </div>

            <form className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]" onSubmit={(event) => {
              event.preventDefault(); setPage(1); setSearch(searchInput.trim());
            }}>
              <input aria-label="Buscar secretaria" type="search" value={searchInput} maxLength={120} placeholder="Buscar por nome ou descrição"
                onChange={(event) => { setSearchInput(event.target.value); if (!event.target.value.trim()) { setSearch(""); setPage(1); } }}
                className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700 placeholder:text-slate-500" />
              <select aria-label="Filtrar secretarias por status" value={status} onChange={(event) => {
                setStatus(event.target.value as DepartmentStatusFilter); setPage(1);
              }} className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700">
                <option value="ALL">Todos os status</option>
                <option value="ACTIVE">Ativas</option>
                <option value="INACTIVE">Inativas</option>
              </select>
              <button className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800">Pesquisar</button>
            </form>
            {isLoading && <LoadingSpinner label="Carregando secretarias" />}
            {isError && <p role="alert" className="text-red-700">Não foi possível carregar as secretarias.</p>}
            {!isLoading && !isError && departments.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600">Nenhuma secretaria encontrada nesta pasta.</p>}
            <ul className="grid min-w-0 items-start gap-3 xl:grid-cols-2">
              {departments.map((department) => (
                <li key={department.id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words text-lg font-bold text-slate-800">{department.name}</h3>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${department.isActive ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200" : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200"}`}>
                      {department.isActive ? "Ativa" : "Inativa"}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">{department.description || "Sem descrição"}</p>
                  <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                    <div><dt>Usuários</dt><dd className="font-semibold text-slate-800">{department._count?.users ?? 0}</dd></div>
                    <div><dt>Solicitações</dt><dd className="font-semibold text-slate-800">{department._count?.serviceRequests ?? 0}</dd></div>
                    <div><dt>Categorias</dt><dd className="font-semibold text-slate-800">{department._count?.serviceCategories ?? 0}</dd></div>
                  </dl>
                  <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-slate-100 pt-4">
                    <button type="button" onClick={() => { setSelectedDepartment(department); setModalOpen(true); }}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                      Editar
                    </button>
                    <details className="min-w-0 max-w-full rounded-xl border border-slate-200 text-sm text-slate-700">
                      <summary className="cursor-pointer rounded-xl px-4 py-2 font-semibold">Mais ações</summary>
                      <div className="grid gap-1 border-t border-slate-100 p-1">
                        {isAdmin && <button type="button" disabled={!department.isActive || municipality?.status === "INACTIVE"} onClick={() => setExecutorDepartmentId(department.id)}
                          className="rounded-lg px-3 py-2 text-left hover:bg-slate-50 disabled:opacity-50">Cadastrar executor</button>}
                        <button type="button" disabled={!department.isActive || municipality?.status === "INACTIVE" || createDepartmentManagerMutation.isPending}
                          onClick={() => { setErrorMessage(""); setManagerDepartment(department); }} className="rounded-lg px-3 py-2 text-left hover:bg-slate-50 disabled:opacity-50">
                          Cadastrar responsável
                        </button>
                        <button type="button" disabled={updateStatusMutation.isPending} onClick={() => confirmStatus(department)}
                          className={`rounded-lg px-3 py-2 text-left hover:bg-slate-50 disabled:opacity-50 ${department.isActive ? "text-red-700 dark:text-red-300" : "text-green-700 dark:text-green-300"}`}>
                          {department.isActive ? "Inativar secretaria" : "Ativar secretaria"}
                        </button>
                      </div>
                    </details>
                  </div>
                </li>
              ))}
            </ul>

            <ListPagination pagination={pagination} onPage={setPage} label="secretarias" />
          </section>
        )}
      </main>
    </>
  );
}

function ListPagination({ pagination, onPage, label }: {
  pagination?: { page: number; totalPages: number; total: number };
  onPage: (page: number) => void;
  label: string;
}) {
  if (!pagination || pagination.totalPages < 2) return null;
  const { page, totalPages, total } = pagination;
  return (
    <nav aria-label={`Páginas de ${label}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
      <p>Página {page} de {totalPages} · {total} {label}</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1}
          className="rounded-xl border border-slate-200 px-3 py-2 disabled:opacity-50">Anterior</button>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= totalPages}
          className="rounded-xl bg-green-700 px-3 py-2 text-white disabled:opacity-50">Próxima</button>
      </div>
    </nav>
  );
}
