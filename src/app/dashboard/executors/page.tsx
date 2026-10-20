"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ConfirmModal } from "@/components/ConfirmModal";
import { useAuthStore } from "@/store/authStore";

import { EditUserModal } from "@/components/EditUserModal";
import type { User } from "@/types/user";
import { updateUser } from "@/services/userService";

import { CreateExecutorModal } from "@/components/CreateExecutorModal";
import {
  listExecutors,
  updateExecutorStatus,
} from "@/services/executorService";

export default function ExecutorsPage() {
  const userRole = useAuthStore((state) => state.user?.role);
  const canCreateExecutor = userRole === "DEPARTMENT_MANAGER";

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isActiveFilter, setIsActiveFilter] = useState("");

  const [selectedExecutor, setSelectedExecutor] = useState<User | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedExecutorStatus, setSelectedExecutorStatus] = useState<{
    id: string;
    name: string;
    isActive: boolean;
  } | null>(null);

  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      updateExecutorStatus(userId, isActive),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["executors"],
      });
    },
  });

  const updateExecutorMutation = useMutation({
    mutationFn: ({
      userId,
      data,
    }: {
      userId: string;
      data: {
        name?: string;
        phone?: string;
        birthDate?: string;
      };
    }) => updateUser(userId, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["executors"],
      });

      setEditModalOpen(false);
      setSelectedExecutor(null);
    },
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["executors", appliedSearch, page, isActiveFilter],
    queryFn: () =>
      listExecutors({
        page,
        limit: 10,
        search: appliedSearch,
        isActive: isActiveFilter === "" ? undefined : isActiveFilter === "true",
      }),
  });

  function handleStatusChange(id: string, isActive: boolean, name: string) {
    setSelectedExecutorStatus({
      id,
      name,
      isActive,
    });

    setStatusModalOpen(true);
  }

  function handleSearch() {
    setPage(1);
    setAppliedSearch(search.trim());
  }

  return (
    <div className="animate-[fadeIn_0.4s_ease-out] space-y-6">
      <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
        <p className="text-sm font-medium text-green-100">
          Gestão de executores
        </p>

        <h1 className="mt-2 text-3xl font-bold md:text-5xl">
          Executores
        </h1>

        <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
          Gerencie os executores vinculados à sua prefeitura.
        </p>
      </div>

      {canCreateExecutor && (
        <div className="flex items-center justify-between rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Cadastrar executor
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Crie usuários executores para atender solicitações da secretaria.
            </p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-green-700/20 transition hover:scale-105 hover:bg-green-800"
          >
            Cadastrar executor
          </button>
        </div>
      )}

      <div className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          value={search}
          onChange={(event) => {
            const value = event.target.value;
            setSearch(value);

            if (value.trim() === "") {
              setPage(1);
              setAppliedSearch("");
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSearch();
            }
          }}
          placeholder="Buscar por nome, e-mail ou CPF..."
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
        />

        <select
          value={isActiveFilter}
          onChange={(event) => {
            setPage(1);
            setIsActiveFilter(event.target.value);
          }}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
        >
          <option value="">Todos</option>
          <option value="true">Ativos</option>
          <option value="false">Inativos</option>
        </select>

        <button
          onClick={handleSearch}
          className="rounded-2xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition-all duration-300 hover:scale-105 hover:bg-green-800 hover:shadow-xl hover:shadow-green-700/30 active:scale-95"
        >
          Pesquisar
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-bold text-slate-900">Lista de executores</h2>
        </div>

        <div className="overflow-x-auto">
          {isLoading && (
            <div className="flex items-center justify-center p-10">
              <LoadingSpinner label="Carregando executores" />
            </div>
          )}

          {isError && (
            <div className="p-6">
              <p className="text-sm text-red-500">
                Erro ao carregar executores.
              </p>
            </div>
          )}

          {!isLoading && !isError && (
            <>
              <div className="border-b border-slate-100 px-6 py-4">
                <p className="text-sm text-slate-600">
                  Total de executores: {data?.meta.total ?? 0}
                </p>
              </div>

              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-slate-100 text-left">
                    <th className="px-6 py-4 text-sm font-semibold text-slate-700">
                      Nome
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-slate-700">
                      E-mail
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-slate-700">
                      Status
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-slate-700">
                      Criado em
                    </th>
                    <th className="px-6 py-4 text-sm font-semibold text-slate-700">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {data?.data.map((executor) => (
                    <tr
                      key={executor.id}
                      className="border-b border-slate-100 transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-slate-900">
                        {executor.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {executor.email}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() =>
                            handleStatusChange(
                              executor.id,
                              !executor.isActive,
                              executor.name,
                            )
                          }
                          disabled={updateStatusMutation.isPending}
                          className={`rounded-xl px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                            executor.isActive
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-red-100 text-red-700 hover:bg-red-200"
                          }`}
                        >
                          {executor.isActive ? "Ativo" : "Inativo"}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {new Date(executor.createdAt).toLocaleDateString(
                          "pt-BR",
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedExecutor(executor);
                            setEditModalOpen(true);
                          }}
                          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-green-200 hover:bg-green-50 hover:text-green-700"
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                <p className="text-sm text-slate-500">
                  Página {data?.meta.page} de {data?.meta.totalPages}
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((prev) => prev - 1)}
                    disabled={page === 1}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Anterior
                  </button>

                  <button
                    onClick={() => setPage((prev) => prev + 1)}
                    disabled={page >= (data?.meta.totalPages ?? 1)}
                    className="rounded-xl bg-green-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <EditUserModal
        open={editModalOpen}
        user={selectedExecutor}
        loading={updateExecutorMutation.isPending}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedExecutor(null);
        }}
        onSubmit={async (data) => {
          if (!selectedExecutor) return;

          await updateExecutorMutation.mutateAsync({
            userId: selectedExecutor.id,
            data,
          });
        }}
      />

      {canCreateExecutor && (
        <CreateExecutorModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}

      <ConfirmModal
        open={statusModalOpen}
        title="Alterar status"
        description={
          selectedExecutorStatus
            ? `Deseja realmente ${
                selectedExecutorStatus.isActive ? "ativar" : "inativar"
              } o executor ${selectedExecutorStatus.name}?`
            : ""
        }
        confirmText="Confirmar"
        loading={updateStatusMutation.isPending}
        onClose={() => {
          setStatusModalOpen(false);
          setSelectedExecutorStatus(null);
        }}
        onConfirm={() => {
          if (!selectedExecutorStatus) return;

          updateStatusMutation.mutate({
            userId: selectedExecutorStatus.id,
            isActive: selectedExecutorStatus.isActive,
          });

          setStatusModalOpen(false);
          setSelectedExecutorStatus(null);
        }}
      />
    </div>
  );
}
