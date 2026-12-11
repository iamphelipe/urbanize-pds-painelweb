"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Building2, Cake, MapPin, Phone, UserRound, type LucideIcon } from "lucide-react";
import { UserManagementDialog, userDialogSecondaryButton } from "@/components/UserManagementDialog";
import { authenticatedFetch } from "@/lib/authenticatedFetch";
import { parseClientResponse } from "@/lib/clientResponse";
import type { User } from "@/types/user";
import { birthDateToday } from "@/validators/birthDateValidator";

type Address = {
  street: string;
  number: string | null;
  noNumber: boolean;
  complement: string | null;
  noComplement: boolean;
  district: string;
  city: string;
  state: string;
  zipCode: string | null;
};

function ageInYears(birthDate?: string | null) {
  const storedDay = birthDate?.slice(0, 10);
  const today = birthDateToday();
  if (!storedDay || !/^\d{4}-\d{2}-\d{2}$/.test(storedDay) || storedDay > today) return null;
  return Number(today.slice(0, 4)) - Number(storedDay.slice(0, 4)) -
    Number(today.slice(5) < storedDay.slice(5));
}

export function UserDetailsModal({ user, canReadAddress, onClose }: {
  user: User; canReadAddress: boolean; onClose: () => void;
}) {
  const [addressResult, setAddressResult] = useState<{ address: Address | null } | "error">();
  const age = ageInYears(user.birthDate);

  useEffect(() => {
    if (!canReadAddress) return;
    const abort = new AbortController();
    void (async () => {
      try {
        const response = await authenticatedFetch(`/api/users/${user.id}/address`, {
          signal: abort.signal, cache: "no-store",
        });
        setAddressResult(await parseClientResponse<{ address: Address | null }>(response, "Endereço indisponível."));
      } catch {
        if (!abort.signal.aborted) setAddressResult("error");
      }
    })();
    return () => abort.abort();
  }, [canReadAddress, user.id]);

  const address = typeof addressResult === "object" ? addressResult.address : null;
  const municipality = address ?? user.municipality;
  const city = municipality ? `${"city" in municipality ? municipality.city : municipality.name}/${municipality.state}` : "Não informada";

  return (
    <UserManagementDialog title="Informações do usuário" description="Consulte os dados cadastrados neste perfil."
      icon={UserRound} onClose={onClose} footer={
        <button type="button" className={userDialogSecondaryButton} onClick={onClose}>Fechar</button>
      }>
      <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Detail label="Nome" icon={UserRound} wide>{user.name}</Detail>
        <Detail label="Idade" icon={Cake}>{age === null ? "Não informada" : `${age} ${age === 1 ? "ano" : "anos"}`}</Detail>
        <Detail label="Telefone" icon={Phone}>{user.phone || "Não informado"}</Detail>
        <Detail label="Cidade" icon={MapPin} wide={!user.department}>{city}</Detail>
        {user.department && <Detail label="Secretaria" icon={Building2}>{user.department.name}</Detail>}
        {canReadAddress && (
          <Detail label="Endereço" icon={MapPin} wide>
            {address ? (
              <>
                {[address.street, address.noNumber ? "s/n" : address.number, address.noComplement ? null : address.complement].filter(Boolean).join(", ")}
                <span className="mt-1 block font-normal text-slate-600">
                  {[address.district, city, address.zipCode && `CEP ${address.zipCode}`].filter(Boolean).join(" · ")}
                </span>
              </>
            ) : addressResult === undefined ? "Carregando…" : addressResult === "error" ? "Não foi possível carregar o endereço." : "Não cadastrado."}
          </Detail>
        )}
      </dl>
    </UserManagementDialog>
  );
}

function Detail({ label, icon: Icon, wide = false, children }: {
  label: string; icon: LucideIcon; wide?: boolean; children: ReactNode;
}) {
  return (
    <div className={`min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="flex items-center gap-2 text-xs font-semibold text-slate-600">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-green-700 dark:text-green-300" />
        {label}
      </dt>
      <dd className="mt-1.5 [overflow-wrap:anywhere] text-sm font-medium leading-relaxed">{children}</dd>
    </div>
  );
}
