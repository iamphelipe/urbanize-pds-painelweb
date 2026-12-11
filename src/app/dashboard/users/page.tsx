"use client";

import { UserDetailsModal } from "@/components/UserDetailsModal";
import { AdminUserAccessModal } from "@/components/AdminUserAccessModal";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";

import { CreateManagerModal } from "@/components/CreateManagerModal";
import { createManager } from "@/services/userService";

import { EditUserModal } from "@/components/EditUserModal";
import type { User } from "@/types/user";

import {
  listUsers,
  updateUser,
  updateUserRole,
  updateUserStatus,
} from "@/services/userService";

import type { UserRole } from "@/types/user";

function canUseGenericRoleChange(role: UserRole) {
  return role === "ADMIN" || role === "CITIZEN";
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const loggedUser = useAuthStore((state) => state.user);

  const isAdmin = loggedUser?.role === "ADMIN";

  const [page, setPage] = useState(1);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [successMessage, setSuccessMessage] = useState("");

  const [detailsUser, setDetailsUser] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const [createManagerModalOpen, setCreateManagerModalOpen] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");

  const [roleFilter, setRoleFilter] = useState<UserRole | null>(null);
  const activeRole = roleFilter ?? (isAdmin ? "MANAGER" : "DEPARTMENT_MANAGER");
  const [adminAction, setAdminAction] = useState<{ user: User; action: "password" | "department" } | null>(null);
  const roleGroups: { role: UserRole; label: string }[] = [
    { role: "MANAGER", label: "Gestores" },
    { role: "DEPARTMENT_MANAGER", label: "Responsáveis de secretaria" },
    { role: "EXECUTOR", label: "Executores" },
    { role: "CITIZEN", label: "Cidadãos" },
    { role: "ADMIN", label: "Administradores" },
  ];
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmText: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: "",
    description: "",
    confirmText: "Confirmar",
    onConfirm: () => {},
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["users", loggedUser?.id, search, page, activeRole, statusFilter],
    queryFn: () =>
      listUsers({
        search,
        page,
        limit: 10,
        role: activeRole,
        isActive:
          statusFilter === "ALL" ? undefined : statusFilter === "ACTIVE",
      }),
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      updateUserRole(userId, role),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      updateUserStatus(userId, isActive),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      userId,
      data,
    }: {
      userId: string;
      data: {
        name?: string;
        phone?: string;
        birthDate?: string;
        municipalityId?: string | null;
      };
    }) => updateUser(userId, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["users"],
      });

      setSuccessMessage("Usuário atualizado com sucesso!");

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);

      setEditModalOpen(false);
      setSelectedUser(null);
    },
  });

  const createManagerMutation = useMutation({
    mutationFn: createManager,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["users"],
      });

      setSuccessMessage("Gestor criado com sucesso!");

      setTimeout(() => {
        setSuccessMessage("");
      }, 3000);

      setCreateManagerModalOpen(false);
    },
  });

  function handleSearch() {
    setPage(1);
    setSearch(searchInput);
  }

function getRoleLabel(role: UserRole) {
  switch (role) {
    case "ADMIN":
      return "Administrador";
    case "MANAGER":
      return "Gestor";
    case "DEPARTMENT_MANAGER":
      return "Responsável de Secretaria";
    case "CITIZEN":
      return "Cidadão";
    case "EXECUTOR":
      return "Executor";
    default:
      return role;
  }
}

  function handleRoleChange(userId: string, role: UserRole) {
    setConfirmModal({
      open: true,
      title: "Alterar cargo",
      description: `Tem certeza que deseja alterar o cargo deste usuário para ${getRoleLabel(role)}?`,
      confirmText: "Alterar",
      onConfirm: async () => {
        try {
          await updateRoleMutation.mutateAsync({
            userId,
            role,
          });

          setSuccessMessage("Cargo atualizado com sucesso!");

          setTimeout(() => {
            setSuccessMessage("");
          }, 3000);

          setConfirmModal((prev) => ({
            ...prev,
            open: false,
          }));
        } catch (error) {
          console.error(error);
          setErrorMessage(
            error instanceof Error ? error.message : "Erro ao atualizar cargo",
          );

          setTimeout(() => {
            setErrorMessage("");
          }, 3000);
        }
      },
    });
  }

  function handleStatusChange(
    userId: string,
    isActive: boolean,
    userName: string,
  ) {
    setConfirmModal({
      open: true,
      title: isActive ? "Ativar usuário" : "Inativar usuário",
      description: `Tem certeza que deseja ${
        isActive ? "ativar" : "inativar"
      } o usuário ${userName}?`,
      confirmText: isActive ? "Ativar" : "Inativar",
      onConfirm: async () => {
        try {
          await updateStatusMutation.mutateAsync({
            userId,
            isActive,
          });

          setSuccessMessage(
            isActive
              ? "Usuário ativado com sucesso!"
              : "Usuário inativado com sucesso!",
          );

          setTimeout(() => {
            setSuccessMessage("");
          }, 3000);

          setConfirmModal((prev) => ({
            ...prev,
            open: false,
          }));
        } catch (error) {
          console.error(error);
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Erro ao atualizar status do usuário",
          );

          setTimeout(() => {
            setErrorMessage("");
          }, 3000);
        }
      },
    });
  }

  function getRoleBadge(role: UserRole) {
    switch (role) {
      case "ADMIN":
        return "bg-red-100 text-red-700 border border-red-200";

      case "MANAGER":
        return "bg-amber-100 text-amber-700 border border-amber-200";

      case "DEPARTMENT_MANAGER":
        return "bg-emerald-100 text-emerald-800 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200";

      case "CITIZEN":
        return "bg-sky-100 text-sky-700 border border-sky-200";

      case "EXECUTOR":
        return "bg-violet-100 text-violet-700 border border-violet-200";

      default:
        return "bg-slate-100 text-slate-700 border border-slate-200";
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner label="Carregando usuários" />
      </div>
    );
  }

  if (isError) {
    return <p className="text-red-600">Erro ao carregar usuários.</p>;
  }

  const pagination = data?.pagination;

  return (
    <>
      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        description={confirmModal.description}
        confirmText={confirmModal.confirmText}
        loading={updateStatusMutation.isPending || updateRoleMutation.isPending}
        onConfirm={confirmModal.onConfirm}
        onClose={() =>
          setConfirmModal((prev) => ({
            ...prev,
            open: false,
          }))
        }
      />

      {detailsUser && <UserDetailsModal key={detailsUser.id} user={detailsUser}
        canReadAddress={isAdmin} onClose={() => setDetailsUser(null)} />}

      <EditUserModal
        open={editModalOpen}
        user={selectedUser}
        loading={updateUserMutation.isPending}
        accessActions={isAdmin && selectedUser && (
          (selectedUser.isActive && ["MANAGER", "DEPARTMENT_MANAGER", "EXECUTOR"].includes(selectedUser.role)) ||
          selectedUser.role === "EXECUTOR"
        ) ? (
          <section className="mt-5 space-y-3 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-700">Acesso e vínculo</h3>
            <div className="flex flex-wrap gap-2">
              {selectedUser.isActive && <button type="button" disabled={updateUserMutation.isPending}
                onClick={() => setAdminAction({ user: selectedUser, action: "password" })}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Senha temporária</button>}
              {selectedUser.role === "EXECUTOR" && <button type="button" disabled={updateUserMutation.isPending}
                onClick={() => setAdminAction({ user: selectedUser, action: "department" })}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Vincular secretaria</button>}
            </div>
          </section>
        ) : undefined}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedUser(null);
        }}
        onSubmit={async (data) => {
          if (!selectedUser) return;

          await updateUserMutation.mutateAsync({
            userId: selectedUser.id,
            data,
          });
        }}
      />

      <CreateManagerModal
        open={createManagerModalOpen}
        loading={createManagerMutation.isPending}
        onClose={() => setCreateManagerModalOpen(false)}
        onSubmit={async (data) => {
          await createManagerMutation.mutateAsync(data);
        }}
      />

      <main className="min-w-0 animate-[fadeIn_0.6s_ease-out]">
        <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-8 text-white shadow-xl shadow-green-900/10">
          <p className="text-sm font-medium text-green-100">
            Gestão de usuários
          </p>

          <h1 className="mt-2 text-3xl font-bold md:text-5xl">
            Gerenciamento de usuários
          </h1>

          <p className="mt-3 max-w-2xl text-sm text-green-50 md:text-base">
            Visualize e gerencie os usuários cadastrados no Urbanize.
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


        {isAdmin && (
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-3xl border border-green-100 bg-white p-5 shadow-sm transition hover:shadow-lg hover:shadow-green-900/5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Cadastrar gestor
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Crie um usuário gestor e vincule-o a uma prefeitura ativa.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setCreateManagerModalOpen(true)}
              className="rounded-2xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition-all duration-300 hover:scale-105 hover:bg-green-800 hover:shadow-xl hover:shadow-green-700/30 active:scale-95"
            >
              Cadastrar gestor
            </button>
          </div>
        )}
        {adminAction && (
          <AdminUserAccessModal {...adminAction} onClose={() => setAdminAction(null)} />
        )}
        <nav aria-label="Perfis de usuários" className="mt-6 flex min-w-0 flex-wrap gap-2">
          {roleGroups.filter(({ role }) => isAdmin || (role !== "MANAGER" && role !== "ADMIN")).map(({ role, label }) => (
            <button key={role} type="button" aria-pressed={activeRole === role}
              onClick={() => { setRoleFilter(role); setPage(1); }}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold ${activeRole === role ? "bg-green-700 text-white" : "bg-white text-slate-700"}`}>
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-6 grid animate-[fadeIn_0.5s_ease-out] grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1fr)_auto_auto]">
          <input
            aria-label="Buscar por nome ou e-mail"
            value={searchInput}
            onChange={(event) => {
              const value = event.target.value;

              setSearchInput(value);

              if (value.trim() === "") {
                setPage(1);
                setSearch("");
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSearch();
              }
            }}
            placeholder="Buscar por nome ou e-mail..."
            className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
          />
          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(
                event.target.value as "ALL" | "ACTIVE" | "INACTIVE",
              );
            }}
            className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100"
          >
            <option value="ALL">Todos os status</option>
            <option value="ACTIVE">Ativos</option>
            <option value="INACTIVE">Inativos</option>
          </select>
          <button
            type="button"
            onClick={handleSearch}
            className="rounded-2xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition-all duration-300 hover:scale-105 hover:bg-green-800 hover:shadow-xl hover:shadow-green-700/30 active:scale-95"
          >
            Pesquisar
          </button>
        </div>

        <div role="table" aria-label="Usuários" className="mt-8 min-w-0 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div role="row" className="sr-only bg-slate-50 px-5 py-4 text-sm font-semibold text-slate-600 2xl:not-sr-only 2xl:grid 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_6rem_6rem_5rem] 2xl:gap-4">
            {["Nome", "E-mail", "Cargo", "Status", "Criado em", "Ações"].map((label) => <span role="columnheader" key={label}>{label}</span>)}
          </div>
          {data?.users?.map((user) => {
            const inactiveSelf = user.id === loggedUser?.id;
            const statusClass = user.isActive ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-950 dark:text-green-200" : "bg-red-100 text-red-700 hover:bg-red-200";
            return (
              <div key={user.id} role="row" className="grid min-w-0 grid-cols-2 items-start gap-x-3 gap-y-3 border-t border-slate-100 px-4 py-4 first:border-t-0 sm:px-5 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_6rem_6rem_5rem] 2xl:items-center 2xl:gap-4">
                <div role="cell" className="col-span-2 min-w-0 2xl:col-span-1">
                  <button type="button" onClick={() => setDetailsUser(user)} className="max-w-full break-words text-left font-semibold text-slate-800 underline decoration-slate-300 underline-offset-4 hover:text-green-700">
                    {user.name}
                  </button>
                </div>
                <div role="cell" className="col-span-2 min-w-0 break-all text-sm text-slate-600 2xl:col-span-1">{user.email}</div>
                <div role="cell" className="col-span-2 min-w-0 sm:col-span-1">
                  {isAdmin && canUseGenericRoleChange(user.role) ? (
                    <select aria-label={`Cargo de ${user.name}`} value={user.role} onChange={(event) => handleRoleChange(user.id, event.target.value as UserRole)}
                      disabled={updateRoleMutation.isPending || inactiveSelf}
                      className={`max-w-full rounded-xl px-3 py-2 text-sm font-medium disabled:opacity-50 ${getRoleBadge(user.role)}`}>
                      <option value="ADMIN">Administrador</option>
                      <option value="CITIZEN">Cidadão</option>
                    </select>
                  ) : (
                    <span className={`inline-block max-w-full rounded-xl px-3 py-2 text-sm font-medium leading-snug ${getRoleBadge(user.role)}`}>
                      {getRoleLabel(user.role)}
                    </span>
                  )}
                </div>
                <div role="cell">
                  {isAdmin ? (
                    <button type="button" aria-label={`Alterar status de ${user.name}`} onClick={() => handleStatusChange(user.id, !user.isActive, user.name)}
                      disabled={updateStatusMutation.isPending || inactiveSelf} className={`rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50 ${statusClass}`}>
                      {user.isActive ? "Ativo" : "Inativo"}
                    </button>
                  ) : <span className={`inline-block rounded-xl px-3 py-2 text-sm font-semibold ${statusClass}`}>{user.isActive ? "Ativo" : "Inativo"}</span>}
                </div>
                <div role="cell" className="self-center text-sm text-slate-600">
                  <span className="block text-xs 2xl:hidden">Criado em</span>{new Date(user.createdAt).toLocaleDateString("pt-BR")}
                </div>
                <div role="cell">
                  <button type="button" onClick={() => { setSelectedUser(user); setEditModalOpen(true); }} disabled={inactiveSelf}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-green-50 disabled:opacity-50">
                    Editar
                  </button>
                </div>
              </div>
            );
          })}
          {data?.users?.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500">Nenhum usuário encontrado.</p>}
        </div>
        {pagination && (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row">
            <p className="text-sm text-slate-500">
              Página{" "}
              <strong className="text-slate-700">{pagination.page}</strong> de{" "}
              <strong className="text-slate-700">
                {pagination.totalPages}
              </strong>{" "}
              — {pagination.total} usuários encontrados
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
