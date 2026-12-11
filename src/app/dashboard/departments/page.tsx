"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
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
import type { Department, DepartmentCategoryInput } from "@/types/department";

type DepartmentStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function DepartmentsPage() {
  const queryClient = useQueryClient();
  const isAdmin = useAuthStore((state) => state.user?.role === "ADMIN");
  const [municipalityId, setMunicipalityId] = useState("");
  const [municipalitySearch, setMunicipalitySearch] = useState("");
  const [executorDepartmentId, setExecutorDepartmentId] = useState<string | null>(null);
  const municipalities = useQuery({
    queryKey: ["department-municipalities", municipalitySearch],
    enabled: isAdmin,
    queryFn: () => listMunicipalities({ limit: 100, status: "ACTIVE", search: municipalitySearch }),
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
    queryKey: ["departments", search, page, status, municipalityId],
    queryFn: () =>
      listDepartments({
        page,
        municipalityId: isAdmin ? municipalityId || undefined : undefined,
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

  function handleSearch() {
    setPage(1);
    setSearch(searchInput.trim());
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner label="Carregando secretarias" />
      </div>
    );
  }

  if (isError) {
    return <p className="text-red-600">Erro ao carregar secretarias.</p>;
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
            ...(isAdmin && { municipalityId }),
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

      <main className="animate-[fadeIn_0.6s_ease-out]">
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

        <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-green-100 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Cadastrar secretaria
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {isAdmin ? "Selecione o município antes de cadastrar uma secretaria." : "Cadastre os setores responsáveis pelos serviços municipais."}
            </p>
          </div>

          {isAdmin && (
            <div className="grid gap-2">
              <label className="grid gap-1 text-sm">Buscar município
                <input value={municipalitySearch} onChange={(event) => setMunicipalitySearch(event.target.value)} className="rounded-xl border px-3 py-2" />
              </label>
              <label className="grid gap-1 text-sm">Município
                <select value={municipalityId} onChange={(event) => { setMunicipalityId(event.target.value); setPage(1); }} className="rounded-xl border px-3 py-2">
                  <option value="">Todos os municípios</option>
                  {municipalities.data?.municipalities.map((municipality) => <option key={municipality.id} value={municipality.id}>{municipality.name}/{municipality.state}</option>)}
                </select>
              </label>
            </div>
          )}
          <button
            type="button"
            disabled={isAdmin && !municipalityId}
            onClick={() => {
              setSelectedDepartment(null);
              setModalOpen(true);
            }}
            className="rounded-2xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-600/20 transition-all duration-300 hover:scale-105 hover:bg-green-700 hover:shadow-xl hover:shadow-green-600/30 active:scale-95"
          >
            Cadastrar secretaria
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <input
            type="text"
            value={searchInput}
            maxLength={120}
            placeholder="Buscar por nome ou descrição..."
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSearch();
              }
            }}
            onChange={(event) => {
              const value = event.target.value;

              setSearchInput(value);

              if (value.trim() === "") {
                setPage(1);
                setSearch("");
              }
            }}
            className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
          />

          <select
            value={status}
            aria-label="Filtrar secretarias por status"
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value as DepartmentStatusFilter);
            }}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="ALL">Todas</option>
            <option value="ACTIVE">Ativas</option>
            <option value="INACTIVE">Inativas</option>
          </select>

          <button
            type="button"
            onClick={handleSearch}
            className="rounded-2xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-600/20 transition-all duration-300 hover:scale-[1.02] hover:bg-green-700"
          >
            Pesquisar
          </button>
        </div>

        <div className="mt-8 overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[1320px] text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Secretaria
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Descrição
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Usuários
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Solicitações
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Categorias
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Status
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Ações
                </th>
              </tr>
            </thead>

            <tbody>
              {departments.map((department) => (
                <tr
                  key={department.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50"
                >
                  <td className="px-6 py-4 font-medium text-slate-800">
                    {department.name}
                    {isAdmin && department.municipality && <p className="text-xs text-slate-500">{department.municipality.name}/{department.municipality.state}</p>}
                  </td>

                  <td className="max-w-sm px-6 py-4 text-sm text-slate-600">
                    <p
                      title={department.description ?? undefined}
                      className="line-clamp-2"
                    >
                      {department.description || "Sem descrição"}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {department._count?.users ?? 0}
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {department._count?.serviceRequests ?? 0}
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {department._count?.serviceCategories ?? 0}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                        department.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {department.isActive ? "Ativa" : "Inativa"}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      {isAdmin && <button type="button" disabled={!department.isActive} onClick={() => setExecutorDepartmentId(department.id)}
                        className="rounded-xl border px-3 py-2 text-sm disabled:opacity-50">Cadastrar executor</button>}
                      <button
                        type="button"
                        disabled={
                          !department.isActive ||
                          createDepartmentManagerMutation.isPending
                        }
                        title={
                          department.isActive
                            ? "Cadastrar responsável"
                            : "Ative a secretaria para cadastrar um responsável"
                        }
                        onClick={() => {
                          setErrorMessage("");
                          setManagerDepartment(department);
                        }}
                        className="rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Responsável
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDepartment(department);
                          setModalOpen(true);
                        }}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700"
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        disabled={updateStatusMutation.isPending}
                        onClick={() => {
                          const nextIsActive = !department.isActive;

                          setErrorMessage("");
                          setConfirmModal({
                            open: true,
                            title: nextIsActive
                              ? "Ativar secretaria"
                              : "Inativar secretaria",
                            description: `Tem certeza que deseja ${
                              nextIsActive ? "ativar" : "inativar"
                            } a secretaria ${department.name}? Essa alteração encerrará as sessões dos usuários vinculados.`,
                            confirmText: nextIsActive ? "Ativar" : "Inativar",
                            onConfirm: async () => {
                              try {
                                await updateStatusMutation.mutateAsync({
                                  departmentId: department.id,
                                  isActive: nextIsActive,
                                });
                              } catch {
                                // O erro é tratado pelo onError da mutation.
                              }
                            },
                          });
                        }}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          department.isActive
                            ? "bg-red-100 text-red-700 hover:bg-red-200"
                            : "bg-green-100 text-green-700 hover:bg-green-200"
                        }`}
                      >
                        {department.isActive ? "Inativar" : "Ativar"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {departments.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    Nenhuma secretaria encontrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.total > 0 && (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row">
            <p className="text-sm text-slate-500">
              Página{" "}
              <strong className="text-slate-700">{pagination.page}</strong> de{" "}
              <strong className="text-slate-700">
                {pagination.totalPages}
              </strong>{" "}
              — {pagination.total} secretarias encontradas
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setPage((currentPage) => Math.max(currentPage - 1, 1))
                }
                disabled={page <= 1}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Anterior
              </button>

              <button
                type="button"
                onClick={() =>
                  setPage((currentPage) =>
                    Math.min(currentPage + 1, pagination.totalPages),
                  )
                }
                disabled={page >= pagination.totalPages}
                className="rounded-xl bg-green-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
