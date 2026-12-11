"use client";

import { useEffect, useRef, useState } from "react";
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
  const dialog = useRef<HTMLDialogElement>(null);
  const [addressResult, setAddressResult] = useState<{ address: Address | null } | "error">();
  const age = ageInYears(user.birthDate);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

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
    <dialog ref={dialog} onCancel={onClose} aria-labelledby="user-details-title"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-800 shadow-xl backdrop:bg-slate-950/60 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <h2 id="user-details-title" className="text-xl font-bold">Informações do usuário</h2>
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold">Fechar</button>
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2 [&_dd]:break-words [&_dt]:text-sm [&_dt]:font-semibold [&_dt]:text-slate-600">
        <div className="min-w-0 sm:col-span-2"><dt>Nome</dt><dd>{user.name}</dd></div>
        <div><dt>Idade</dt><dd>{age === null ? "Não informada" : `${age} ${age === 1 ? "ano" : "anos"}`}</dd></div>
        <div><dt>Telefone</dt><dd>{user.phone || "Não informado"}</dd></div>
        <div><dt>Cidade</dt><dd>{city}</dd></div>
        {user.department && <div><dt>Secretaria</dt><dd>{user.department.name}</dd></div>}
        {canReadAddress && <div className="min-w-0 sm:col-span-2">
          <dt>Endereço</dt>
          <dd>
            {address ? (
              <>
                {[address.street, address.noNumber ? "s/n" : address.number, address.noComplement ? null : address.complement].filter(Boolean).join(", ")}
                <br />
                {[address.district, city, address.zipCode && `CEP ${address.zipCode}`].filter(Boolean).join(" · ")}
              </>
            ) : addressResult === undefined ? "Carregando…" : addressResult === "error" ? "Não foi possível carregar o endereço." : "Não cadastrado."}
          </dd>
        </div>}
      </dl>
    </dialog>
  );
}
