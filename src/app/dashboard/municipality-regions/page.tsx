"use client";

import { useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ConfirmModal } from "@/components/ConfirmModal";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { MunicipalityRegionModal } from "@/components/MunicipalityRegionModal";

import {
  createMunicipalityRegion,
  listMunicipalityRegions,
  updateMunicipalityRegion,
  updateMunicipalityRegionStatus,
} from "@/services/municipalityRegionService";

import type { MunicipalityRegion } from "@/types/municipalityRegion";

type RegionStatusFilter =
  | "ALL"
  | "ACTIVE"
  | "INACTIVE";

interface ConfirmState {
  open: boolean;
  region: MunicipalityRegion | null;
}

export default function MunicipalityRegionsPage() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] =
    useState(false);

  const [selectedRegion, setSelectedRegion] =
    useState<MunicipalityRegion | null>(null);

  const [searchInput, setSearchInput] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState<RegionStatusFilter>("ALL");

  const [page, setPage] =
    useState(1);

  const [successMessage, setSuccessMessage] =
    useState("");

  const [errorMessage, setErrorMessage] =
    useState("");

  const [confirmState, setConfirmState] =
    useState<ConfirmState>({
      open: false,
      region: null,
    });

  function showSuccess(message: string) {
    setErrorMessage("");
    setSuccessMessage(message);

    window.setTimeout(() => {
      setSuccessMessage("");
    }, 3000);
  }

  function showError(message: string) {
    setSuccessMessage("");
    setErrorMessage(message);
  }

  const {
    data,
    isLoading,
    isError,
  } = useQuery({
    queryKey: [
      "municipality-regions",
      search,
      page,
      status,
    ],
    queryFn: () =>
      listMunicipalityRegions({
        page,
        limit: 10,
        search: search || undefined,
        isActive:
          status === "ALL"
            ? undefined
            : status === "ACTIVE",
      }),
  });

  const regions =
    data?.regions ?? [];

  const pagination =
    data?.pagination;

  const createMutation = useMutation({
    mutationFn: createMunicipalityRegion,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["municipality-regions"],
      });

      showSuccess(
        "Distrito cadastrado com sucesso!",
      );

      setModalOpen(false);
      setSelectedRegion(null);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      regionId,
      name,
    }: {
      regionId: string;
      name: string;
    }) =>
      updateMunicipalityRegion(
        regionId,
        { name },
      ),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["municipality-regions"],
      });

      showSuccess(
        "Distrito atualizado com sucesso!",
      );

      setModalOpen(false);
      setSelectedRegion(null);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      regionId,
      isActive,
    }: {
      regionId: string;
      isActive: boolean;
    }) =>
      updateMunicipalityRegionStatus(
        regionId,
        isActive,
      ),

    onSuccess: (_region, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["municipality-regions"],
      });

      showSuccess(
        variables.isActive
          ? "Distrito reativado com sucesso!"
          : "Distrito desativado com sucesso!",
      );

      setConfirmState({
        open: false,
        region: null,
      });
    },

    onError: (error) => {
      showError(
        error instanceof Error
          ? error.message
          : "Erro ao atualizar o status do distrito.",
      );

      setConfirmState({
        open: false,
        region: null,
      });
    },
  });

  function handleSearch() {
    setPage(1);
    setSearch(
      searchInput.trim(),
    );
  }

  function handleStatusChange(
    value: RegionStatusFilter,
  ) {
    setPage(1);
    setStatus(value);
  }

  const regionToConfirm =
    confirmState.region;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner label="Carregando distritos" />
      </div>
    );
  }

  if (isError) {
    return (
      <p className="text-red-600 dark:text-red-400">
        Erro ao carregar distritos.
      </p>
    );
  }

  return (
    <>
      <MunicipalityRegionModal
        open={modalOpen}
        region={selectedRegion}
        loading={
          createMutation.isPending ||
          updateMutation.isPending
        }
        onClose={() => {
          if (
            createMutation.isPending ||
            updateMutation.isPending
          ) {
            return;
          }

          setModalOpen(false);
          setSelectedRegion(null);
        }}
        onSubmit={async ({ name }) => {
          if (selectedRegion) {
            await updateMutation.mutateAsync({
              regionId:
                selectedRegion.id,
              name,
            });

            return;
          }

          await createMutation.mutateAsync({
            name,
          });
        }}
      />

      <ConfirmModal
        open={
          confirmState.open &&
          regionToConfirm !== null
        }
        title={
          regionToConfirm?.isActive
            ? "Desativar distrito?"
            : "Reativar distrito?"
        }
        description={
          regionToConfirm ? (
            <>
              Você está prestes a{" "}
              {regionToConfirm.isActive
                ? "desativar"
                : "reativar"}{" "}
              o distrito{" "}
              <strong>
                {regionToConfirm.name}
              </strong>
              .
              {regionToConfirm.isActive && (
                <>
                  {" "}
                  Ele deixará de ficar
                  disponível para novas
                  solicitações, mas o
                  histórico existente será
                  preservado.
                </>
              )}
            </>
          ) : (
            ""
          )
        }
        confirmText={
          regionToConfirm?.isActive
            ? "Desativar distrito"
            : "Reativar distrito"
        }
        loadingText="Atualizando distrito..."
        loading={
          statusMutation.isPending
        }
        variant={
          regionToConfirm?.isActive
            ? "warning"
            : "success"
        }
        onClose={() => {
          if (
            statusMutation.isPending
          ) {
            return;
          }

          setConfirmState({
            open: false,
            region: null,
          });
        }}
        onConfirm={() => {
          if (!regionToConfirm) {
            return;
          }

          statusMutation.mutate({
            regionId:
              regionToConfirm.id,
            isActive:
              !regionToConfirm.isActive,
          });
        }}
      />

      <main className="animate-[fadeIn_0.6s_ease-out]">
        <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10 dark:border-green-900/40">
          <p className="text-sm font-medium text-green-100">
            Organização territorial
          </p>

          <h1 className="mt-2 text-3xl font-bold md:text-5xl">
            Distritos
          </h1>

          <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
            Cadastre e gerencie os distritos
            pertencentes ao seu município.
          </p>
        </div>

        {successMessage && (
          <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700 dark:border-green-900/60 dark:bg-green-950/40 dark:text-green-300">
            {successMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        <section className="mt-8 flex flex-col gap-4 rounded-3xl border border-green-100 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
              Cadastrar distrito
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Inclua apenas distritos
              oficialmente pertencentes ao
              município.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedRegion(null);
              setModalOpen(true);
            }}
            className="rounded-2xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-600/20 transition hover:bg-green-700 active:scale-95"
          >
            Cadastrar distrito
          </button>
        </section>

        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="flex flex-1 gap-2">
              <input
                type="text"
                value={searchInput}
                maxLength={120}
                placeholder="Buscar distrito..."
                onChange={(event) => {
                  const value =
                    event.target.value;

                  setSearchInput(value);

                  if (
                    value.trim() === ""
                  ) {
                    setPage(1);
                    setSearch("");
                  }
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter"
                  ) {
                    handleSearch();
                  }
                }}
                className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-green-500 dark:focus:ring-green-900/40"
              />

              <button
                type="button"
                onClick={handleSearch}
                className="rounded-2xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600"
              >
                Buscar
              </button>
            </div>

            <select
              value={status}
              onChange={(event) =>
                handleStatusChange(
                  event.target
                    .value as RegionStatusFilter,
                )
              }
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="ALL">
                Todos os status
              </option>

              <option value="ACTIVE">
                Ativos
              </option>

              <option value="INACTIVE">
                Inativos
              </option>
            </select>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
            {regions.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  Nenhum distrito encontrado.
                </p>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Ajuste os filtros ou
                  cadastre um novo distrito.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        Distrito
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Status
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Solicitações
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Ações
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {regions.map(
                      (region) => (
                        <tr
                          key={region.id}
                          className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">
                              {
                                region.name
                              }
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                region.isActive
                                  ? "bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-950/40 dark:text-green-300 dark:ring-green-900/60"
                                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                              }`}
                            >
                              {region.isActive
                                ? "Ativo"
                                : "Inativo"}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                            {region._count
                              ?.serviceRequests ??
                              0}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRegion(
                                    region,
                                  );
                                  setModalOpen(
                                    true,
                                  );
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                              >
                                Editar
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState(
                                    {
                                      open: true,
                                      region,
                                    },
                                  )
                                }
                                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                                  region.isActive
                                    ? "bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
                                    : "bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-950/40 dark:text-green-300"
                                }`}
                              >
                                {region.isActive
                                  ? "Desativar"
                                  : "Reativar"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {pagination &&
            pagination.totalPages > 1 && (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Página {pagination.page} de{" "}
                  {pagination.totalPages} —{" "}
                  {pagination.total} distrito
                  {pagination.total === 1
                    ? ""
                    : "s"}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={
                      pagination.page <= 1
                    }
                    onClick={() =>
                      setPage(
                        (current) =>
                          current - 1,
                      )
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Anterior
                  </button>

                  <button
                    type="button"
                    disabled={
                      pagination.page >=
                      pagination.totalPages
                    }
                    onClick={() =>
                      setPage(
                        (current) =>
                          current + 1,
                      )
                    }
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            )}
        </section>
      </main>
    </>
  );
}