"use client";

import { UserDetailsModal } from "@/components/UserDetailsModal";
import { AdminUserAccessModal } from "@/components/AdminUserAccessModal";
import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Folder, FolderOpen } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useRef, useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";

import { CreateManagerModal } from "@/components/CreateManagerModal";
import { createManager } from "@/services/userService";
import { listMunicipalities } from "@/services/municipalityService";
import type { Municipality } from "@/types/municipality";

import { EditUserModal } from "@/components/EditUserModal";
import type { UpdateUserData, User } from "@/types/user";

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

const roleGroups: { role: UserRole; label: string }[] = [
  { role: "MANAGER", label: "Gestores" },
  { role: "DEPARTMENT_MANAGER", label: "Responsáveis de secretaria" },
  { role: "EXECUTOR", label: "Executores" },
  { role: "CITIZEN", label: "Cidadãos" },
  { role: "ADMIN", label: "Administradores" },
];

const wideUserGrid =
  "@min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)_5.5rem_6rem_5rem] @min-[54rem]:gap-x-4";

function FolderCard({ label, description, onOpen }: {
  label: string;
  description: string;
  onOpen: () => void;
}) {
  return (
    <button type="button" onClick={onOpen}
      className="flex h-full w-full min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-800 shadow-sm hover:border-green-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200">
        <Folder aria-hidden="true" size={22} />
      </span>
      <span className="min-w-0">
        <span className="block break-words font-semibold">{label}</span>
        <span className="text-sm text-slate-600">{description}</span>
      </span>
    </button>
  );
}

export default function UsersPage() {
  const queryClient = useQueryClient();
  const loggedUser = useAuthStore((state) => state.user);

  const isAdmin = loggedUser?.role === "ADMIN";
  const [municipality, setMunicipality] = useState<Municipality | "unassigned" | null>(null);
  const [municipalityInput, setMunicipalityInput] = useState("");
  const [municipalitySearch, setMunicipalitySearch] = useState("");
  const [municipalityPage, setMunicipalityPage] = useState(1);
  const atMunicipalities = isAdmin && municipality === null;
  const selectedMunicipality = municipality === "unassigned" ? null : municipality;
  const municipalityFolder = isAdmin
    ? selectedMunicipality?.id ?? (municipality === "unassigned" ? "unassigned" : undefined)
    : undefined;
  const municipalityLabel = selectedMunicipality
    ? `${selectedMunicipality.name} – ${selectedMunicipality.state}`
    : municipality === "unassigned"
      ? "Sem município vinculado"
      : loggedUser?.municipality
        ? `${loggedUser.municipality.name} – ${loggedUser.municipality.state}`
        : "Usuários do seu município";
  const municipalities = useQuery({
    queryKey: ["municipalities", "users", loggedUser?.id, municipalitySearch, municipalityPage],
    enabled: atMunicipalities,
    queryFn: () => listMunicipalities({ page: municipalityPage, limit: 18, search: municipalitySearch }),
  });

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
  const [adminAction, setAdminAction] = useState<{ user: User; action: "password" | "department" } | null>(null);
  const accessTrigger = useRef<HTMLButtonElement>(null);
  const visibleRoleGroups = roleGroups.filter(
    ({ role }) => isAdmin || (role !== "MANAGER" && role !== "ADMIN"),
  );
  const currentFolder = atMunicipalities
    ? undefined
    : visibleRoleGroups.find(({ role }) => role === roleFilter);
  const activeRole = currentFolder?.role;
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

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["users", loggedUser?.id, municipalityFolder, search, page, activeRole, statusFilter],
    enabled: Boolean(loggedUser && activeRole),
    queryFn: () =>
      listUsers({
        search,
        page,
        limit: 10,
        role: activeRole,
        municipalityFolder,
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
      data: UpdateUserData;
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
    setSearch(searchInput.trim());
  }

  function openFolder(role: UserRole | null) {
    setRoleFilter(role);
    setPage(1);
    setSearch("");
    setSearchInput("");
    setStatusFilter("ALL");
  }

  function openMunicipality(value: Municipality | "unassigned" | null) {
    setMunicipality(value);
    openFolder(null);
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
        canEditEmail={isAdmin}
        covered={Boolean(adminAction)}
        loading={updateUserMutation.isPending}
        accessActions={isAdmin && selectedUser && (
          (selectedUser.isActive && ["MANAGER", "DEPARTMENT_MANAGER", "EXECUTOR"].includes(selectedUser.role)) ||
          selectedUser.role === "EXECUTOR"
        ) ? (
          <section className="mt-5 space-y-3 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-700">Acesso e vínculo</h3>
            <div className="flex flex-wrap gap-2">
              {selectedUser.isActive && <button type="button" disabled={updateUserMutation.isPending}
                onClick={(event) => { accessTrigger.current = event.currentTarget; setAdminAction({ user: selectedUser, action: "password" }); }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Senha temporária</button>}
              {selectedUser.role === "EXECUTOR" && <button type="button" disabled={updateUserMutation.isPending}
                onClick={(event) => { accessTrigger.current = event.currentTarget; setAdminAction({ user: selectedUser, action: "department" }); }}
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
        municipality={selectedMunicipality ?? undefined}
        loading={createManagerMutation.isPending}
        onClose={() => setCreateManagerModalOpen(false)}
        onSubmit={async (data) => {
          await createManagerMutation.mutateAsync(data);
        }}
      />

      <main className="min-w-0 animate-[fadeIn_0.6s_ease-out]">
        <div className="rounded-3xl border border-green-100 bg-gradient-to-r from-green-700 to-emerald-600 p-5 text-white shadow-xl shadow-green-900/10 sm:p-8">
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


        {atMunicipalities ? (
          <section className="mt-6 min-w-0 space-y-5" aria-labelledby="user-municipalities">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 id="user-municipalities" className="text-xl font-bold text-slate-800">Municípios</h2>
              <p className="mt-1 text-sm text-slate-600">Abra a pasta de um município para ver seus usuários por perfil.</p>
              <form className="mt-4 flex min-w-0 flex-col gap-2 sm:flex-row" onSubmit={(event) => {
                event.preventDefault();
                setMunicipalityPage(1);
                setMunicipalitySearch(municipalityInput.trim());
              }}>
                <input type="search" aria-label="Buscar município" placeholder="Ex.: Aparecida de Goiânia"
                  maxLength={120} value={municipalityInput} onChange={(event) => {
                    setMunicipalityInput(event.target.value);
                    if (!event.target.value.trim()) {
                      setMunicipalityPage(1);
                      setMunicipalitySearch("");
                    }
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-700 placeholder:text-slate-500" />
                <button className="rounded-xl bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800">Pesquisar município</button>
              </form>
            </div>
            {municipalities.isLoading && <LoadingSpinner label="Carregando municípios" />}
            {municipalities.isError && <p role="alert" className="text-red-700 dark:text-red-300">
              Não foi possível carregar os municípios.{" "}
              <button type="button" className="underline" onClick={() => void municipalities.refetch()}>Tentar novamente</button>
            </p>}
            {municipalities.data?.municipalities.length === 0 && <p className="text-slate-600">Nenhum município encontrado.</p>}
            <ul className="grid min-w-0 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {municipalities.data?.municipalities.map((city) => (
                <li key={city.id} className="min-w-0">
                  <FolderCard label={`${city.name} – ${city.state}`}
                    description={city.status === "ACTIVE" ? "Ver perfis" : "Município inativo · ver perfis"}
                    onOpen={() => openMunicipality(city)} />
                </li>
              ))}
            </ul>
            {municipalities.data && municipalities.data.pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button type="button" disabled={municipalityPage <= 1} onClick={() => setMunicipalityPage(municipalityPage - 1)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-700 disabled:opacity-50">Anterior</button>
                <span className="px-2 text-slate-600">Página {municipalityPage} de {municipalities.data.pagination.totalPages}</span>
                <button type="button" disabled={municipalityPage >= municipalities.data.pagination.totalPages} onClick={() => setMunicipalityPage(municipalityPage + 1)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-700 disabled:opacity-50">Próxima</button>
              </div>
            )}
            {!municipalitySearch && (
              <div className="border-t border-slate-200 pt-5">
                <div className="w-full sm:max-w-md">
                  <FolderCard label="Sem município vinculado" description="Ver contas sem vínculo com um município cadastrado"
                    onOpen={() => openMunicipality("unassigned")} />
                </div>
              </div>
            )}
          </section>
        ) : !currentFolder ? (
          <section className="mt-6 min-w-0 space-y-5" aria-labelledby="user-folders">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              {isAdmin && <button type="button" onClick={() => openMunicipality(null)}
                className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:underline dark:text-green-300">
                <ArrowLeft aria-hidden="true" size={16} /> Todos os municípios
              </button>}
              <h2 id="user-folders" className="text-xl font-bold text-slate-800">{municipalityLabel}</h2>
              <p className="mt-1 text-sm text-slate-600">Abra uma subpasta para ver os usuários daquele perfil.</p>
            </div>
            <ul className="grid min-w-0 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {loggedUser && visibleRoleGroups.map(({ role, label }) => (
                <li key={role} className="min-w-0">
                  <FolderCard label={label} description="Ver usuários" onOpen={() => openFolder(role)} />
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="mt-6 min-w-0 space-y-5" aria-labelledby="user-folder-title">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <button type="button" onClick={() => openFolder(null)}
                className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:underline dark:text-green-300">
                <ArrowLeft aria-hidden="true" size={16} /> Perfis de {municipalityLabel}
              </button>
              <div className="flex min-w-0 flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <h2 id="user-folder-title" className="flex items-start gap-2 text-xl font-bold text-slate-800">
                    <FolderOpen aria-hidden="true" className="mt-1 shrink-0" size={21} />
                    <span className="min-w-0 break-words">{currentFolder.label}</span>
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {municipalityLabel}
                  </p>
                </div>
                {activeRole === "MANAGER" && isAdmin && selectedMunicipality?.status === "ACTIVE" && (
                  <button type="button" onClick={() => setCreateManagerModalOpen(true)}
                    className="shrink-0 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800">
                    Cadastrar gestor
                  </button>
                )}
              </div>
            </div>
            <form className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]" onSubmit={(event) => {
              event.preventDefault();
              handleSearch();
            }}>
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
                type="submit"
                className="rounded-2xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition-all duration-300 hover:scale-105 hover:bg-green-800 hover:shadow-xl hover:shadow-green-700/30 active:scale-95"
              >
                Pesquisar
              </button>
            </form>

            {isLoading && <LoadingSpinner label="Carregando usuários" />}
            {isError && (
              <p role="alert" className="text-red-700 dark:text-red-300">
                Não foi possível carregar os usuários.{" "}
                <button type="button" onClick={() => void refetch()} className="underline">Tentar novamente</button>
              </p>
            )}
            {data?.users?.length === 0 && (
              <p className="rounded-3xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-600">Nenhum usuário encontrado.</p>
            )}
            {Boolean(data?.users?.length) && (
              <div role="table" aria-label={`Usuários: ${currentFolder.label}`} className="@container min-w-0 rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div role="row" className={`hidden rounded-t-[23px] bg-slate-50 px-5 py-4 text-sm font-semibold text-slate-600 @min-[54rem]:grid ${wideUserGrid}`}>
                  {["Nome", "E-mail", "Cargo", "Status", "Criado em", "Ações"].map((label) => <span role="columnheader" key={label}>{label}</span>)}
                </div>
                {data?.users?.map((user) => {
                  const inactiveSelf = user.id === loggedUser?.id;
                  const statusClass = user.isActive ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-950 dark:text-green-200" : "bg-red-100 text-red-700 hover:bg-red-200";
                  return (
                    <div key={user.id} role="row" className={`grid min-w-0 grid-cols-2 items-start gap-3 px-4 py-4 not-last:border-b not-last:border-slate-200 sm:px-5 @min-[54rem]:items-center ${wideUserGrid}`}>
                      <div role="cell" className="col-span-2 min-w-0 @min-[54rem]:col-span-1">
                        <button type="button" onClick={() => setDetailsUser(user)} className="max-w-full [overflow-wrap:anywhere] text-left font-semibold text-slate-800 underline decoration-slate-300 underline-offset-4 hover:text-green-700">
                          {user.name}
                        </button>
                      </div>
                      <div role="cell" className="col-span-2 min-w-0 [overflow-wrap:anywhere] text-sm text-slate-600 @min-[54rem]:col-span-1">{user.email}</div>
                      <div role="cell" className="min-w-0">
                        {isAdmin && canUseGenericRoleChange(user.role) ? (
                          <select aria-label={`Cargo de ${user.name}`} value={user.role} onChange={(event) => handleRoleChange(user.id, event.target.value as UserRole)}
                            disabled={updateRoleMutation.isPending || inactiveSelf}
                            className={`max-w-full rounded-xl px-3 py-2 text-sm font-medium disabled:opacity-50 ${getRoleBadge(user.role)}`}>
                            <option value="ADMIN">Administrador</option>
                            <option value="CITIZEN">Cidadão</option>
                          </select>
                        ) : (
                          <span className={`inline-block max-w-full rounded-xl px-3 py-2 [overflow-wrap:anywhere] text-sm font-medium leading-snug ${getRoleBadge(user.role)}`}>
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
                        <span className="block text-xs @min-[54rem]:hidden">Criado em</span>{new Date(user.createdAt).toLocaleDateString("pt-BR")}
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
              </div>
            )}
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
          </section>
        )}
        {adminAction && (
          <AdminUserAccessModal {...adminAction} onClose={() => {
            setAdminAction(null);
            requestAnimationFrame(() => accessTrigger.current?.focus());
          }} />
        )}
      </main>
    </>
  );
}
