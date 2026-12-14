"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ConfirmModal } from "@/components/ConfirmModal";

import { MunicipalityModal } from "@/components/CreateMunicipalityModal";
import {
  createMunicipality,
  listMunicipalities,
  updateMunicipality,
  updateMunicipalityStatus,
} from "@/services/municipalityService";

import type { Municipality } from "@/types/municipality";

export default function MunicipalitiesPage() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const [status, setStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [page, setPage] = useState(1);

  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: "",
    description: "",
    confirmText: "Confirmar",
    onConfirm: () => {},
  });

  const [selectedMunicipality, setSelectedMunicipality] =
    useState<Municipality | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["municipalities", search, page, status],
    queryFn: () =>
      listMunicipalities({
        page,
        limit: 10,
        search,
        status: status === "ALL" ? undefined : status,
      }),
  });

  const municipalities = data?.municipalities ?? [];
  const pagination = data?.pagination;

  const createMunicipalityMutation = useMutation({
    mutationFn: createMunicipality,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["municipalities"],
      });

      setSuccessMessage("Município cadastrado com sucesso!");

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);

      setModalOpen(false);
    },
  });

  const updateMunicipalityMutation = useMutation({
    mutationFn: ({
      municipalityId,
      data,
    }: {
      municipalityId: string;
      data: {
        name: string;
        state: string;
      };
    }) => updateMunicipality(municipalityId, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["municipalities"],
      });

      setSuccessMessage("Município atualizado com sucesso!");

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);

      setModalOpen(false);
      setSelectedMunicipality(null);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({
      municipalityId,
      status,
    }: {
      municipalityId: string;
      status: "ACTIVE" | "INACTIVE";
    }) => updateMunicipalityStatus(municipalityId, status),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["municipalities"],
      });

      setSuccessMessage("Status do município atualizado com sucesso!");

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);

      setConfirmModal((prev) => ({
        ...prev,
        open: false,
      }));
    },
  });

  function handleSearch() {
    setSearch(searchInput);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner label="Carregando municípios" />
      </div>
    );
  }

  if (isError) {
    return <p className="text-red-600">Erro ao carregar municípios.</p>;
  }

  return (
    <>
      <MunicipalityModal
        open={modalOpen}
        municipality={selectedMunicipality}
        loading={
          createMunicipalityMutation.isPending ||
          updateMunicipalityMutation.isPending
        }
        onClose={() => {
          setModalOpen(false);
          setSelectedMunicipality(null);
        }}
        onSubmit={async (data) => {
          if (selectedMunicipality) {
            await updateMunicipalityMutation.mutateAsync({
              municipalityId: selectedMunicipality.id,
              data,
            });

            return;
          }

          await createMunicipalityMutation.mutateAsync(data);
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
          setConfirmModal((prev) => ({
            ...prev,
            open: false,
          }))
        }
      />

      <main className="animate-[fadeIn_0.6s_ease-out]">
        <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
          <p className="text-sm font-medium text-green-100">
            Gestão de municípios
          </p>

          <h1 className="mt-2 text-3xl font-bold md:text-5xl">
            Municípios
          </h1>

          <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
            Gerencie as prefeituras cadastradas no Urbanize.
          </p>
        </div>

        {successMessage && (
          <div className="mt-4 animate-[fadeIn_0.3s_ease-out] rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            {successMessage}
          </div>
        )}



        <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-green-100 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Cadastrar município
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Cadastre novas prefeituras clientes no sistema Urbanize.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-2xl bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-600/20 transition-all duration-300 hover:scale-105 hover:bg-green-700 hover:shadow-xl hover:shadow-green-600/30 active:scale-95"
          >
            Cadastrar município
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <input
            type="text"
            placeholder="Buscar município ou estado..."
            value={searchInput}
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
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value as "ALL" | "ACTIVE" | "INACTIVE");
            }}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="ALL">Todos</option>
            <option value="ACTIVE">Ativos</option>
            <option value="INACTIVE">Inativos</option>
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
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Município
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Estado
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Usuários
                </th>

                <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                  Solicitações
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
              {municipalities.map((municipality) => (
                <tr
                  key={municipality.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50"
                >
                  <td className="px-6 py-4 font-medium text-slate-800">
                    {municipality.name}
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {municipality.state}
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {municipality._count?.users ?? 0}
                  </td>

                  <td className="px-6 py-4 text-slate-600">
                    {municipality._count?.requests ?? 0}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                        municipality.status === "ACTIVE"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {municipality.status === "ACTIVE" ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMunicipality(municipality);
                          setModalOpen(true);
                        }}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus =
                            municipality.status === "ACTIVE"
                              ? "INACTIVE"
                              : "ACTIVE";

                          setConfirmModal({
                            open: true,
                            title:
                              nextStatus === "ACTIVE"
                                ? "Ativar município"
                                : "Inativar município",
                            description: `Tem certeza que deseja ${
                              nextStatus === "ACTIVE" ? "ativar" : "inativar"
                            } o município ${municipality.name}?`,
                            confirmText:
                              nextStatus === "ACTIVE" ? "Ativar" : "Inativar",
                            onConfirm: async () => {
                              await updateStatusMutation.mutateAsync({
                                municipalityId: municipality.id,
                                status: nextStatus,
                              });
                            },
                          });
                        }}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                          municipality.status === "ACTIVE"
                            ? "bg-red-100 text-red-700 hover:bg-red-200"
                            : "bg-green-100 text-green-700 hover:bg-green-200"
                        }`}
                      >
                        {municipality.status === "ACTIVE"
                          ? "Inativar"
                          : "Ativar"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {municipalities.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    Nenhum município encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pagination && (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row">
            <p className="text-sm text-slate-500">
              Página{" "}
              <strong className="text-slate-700">{pagination.page}</strong> de{" "}
              <strong className="text-slate-700">
                {pagination.totalPages}
              </strong>{" "}
              — {pagination.total} municípios encontrados
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((oldPage) => Math.max(oldPage - 1, 1))}
                disabled={page <= 1}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Anterior
              </button>

              <button
                type="button"
                onClick={() =>
                  setPage((oldPage) =>
                    Math.min(oldPage + 1, pagination.totalPages),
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
