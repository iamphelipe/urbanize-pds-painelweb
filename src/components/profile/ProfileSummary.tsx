import {
  BadgeCheck,
  Building2,
  CalendarDays,
  IdCard,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";

import type { Profile } from "@/types/profile";

function getInitials(name: string) {
  const names = name.trim().split(/\s+/).filter(Boolean);

  if (names.length === 0) return "U";
  if (names.length === 1) return names[0].charAt(0).toUpperCase();

  return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
}

function getRoleLabel(role: Profile["role"]) {
  const labels: Record<Profile["role"], string> = {
    ADMIN: "Administrador",
    MANAGER: "Gestor municipal",
    DEPARTMENT_MANAGER: "Responsável de Secretaria",
    EXECUTOR: "Executor",
  };

  return labels[role];
}

function formatCpf(cpf: string | null) {
  if (!cpf) return "Não informado";

  const digits = cpf.replace(/\D/g, "");

  return digits.replace(
    /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
    "$1.$2.$3-$4",
  );
}

function formatPhone(phone: string | null) {
  if (!phone) return "Não informado";

  const digits = phone.replace(/\D/g, "");

  if (digits.length === 11) {
    return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  }

  if (digits.length === 10) {
    return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  }

  return phone;
}

function formatDate(date: string | null) {
  if (!date) return "Não informada";

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
  }).format(new Date(date));
}

export function ProfileSummary({ profile }: { profile: Profile }) {
  const details = [
    {
      label: "E-mail",
      value: profile.email,
      icon: Mail,
    },
    {
      label: "Telefone",
      value: formatPhone(profile.phone),
      icon: Phone,
    },
    {
      label: "CPF",
      value: formatCpf(profile.cpf),
      icon: IdCard,
    },
    {
      label: "Nascimento",
      value: formatDate(profile.birthDate),
      icon: CalendarDays,
    },
    {
      label: "Município",
      value: profile.municipality
        ? `${profile.municipality.name} - ${profile.municipality.state}`
        : "Não vinculado",
      icon: Building2,
    },
    {
      label: "Cadastro",
      value: formatDate(profile.createdAt),
      icon: UserRound,
    },
  ];

  return (
    <aside className="self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="bg-gradient-to-br from-green-700 to-emerald-600 px-6 py-8 text-center text-white">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/30 bg-white/15 text-3xl font-bold shadow-xl">
          {getInitials(profile.name)}
        </div>

        <h2 className="mt-4 text-xl font-bold">{profile.name}</h2>
        <p className="mt-1 text-sm text-green-50">
          {getRoleLabel(profile.role)}
        </p>

        <span
          className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            profile.isActive
              ? "bg-white/20 text-white"
              : "bg-red-950/30 text-red-50"
          }`}
        >
          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {profile.isActive ? "Conta ativa" : "Conta inativa"}
        </span>
      </div>

      <div className="divide-y divide-slate-100 px-6 dark:divide-slate-800">
        {details.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex gap-3 py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-300">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {label}
              </dt>
              <dd className="mt-0.5 break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                {value}
              </dd>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
