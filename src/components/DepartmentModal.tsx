"use client";

import { LoadingSpinner } from "@/components/LoadingSpinner";

import { useState } from "react";

import type {
  Department,
  DepartmentCategoryInput,
  ServiceCategory,
} from "@/types/department";

interface CategoryDraft {
  key: string;
  id?: string;
  name: string;
  description: string;
}

interface DepartmentFormData {
  name: string;
  description: string;
  categories: DepartmentCategoryInput[];
}

let nextCategoryDraftId = 0;

function createCategoryDraft(category?: ServiceCategory): CategoryDraft {
  return {
    key: category?.id ?? `new-category-${nextCategoryDraftId++}`,
    id: category?.id,
    name: category?.name ?? "",
    description: category?.description ?? "",
  };
}

function normalizeCategoryName(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

interface DepartmentModalProps {
  open: boolean;
  department?: Department | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (data: DepartmentFormData) => Promise<void>;
}

export function DepartmentModal({
  open,
  ...contentProps
}: DepartmentModalProps) {
  if (!open) return null;

  return (
    <DepartmentModalContent
      key={contentProps.department?.id ?? "new"}
      {...contentProps}
    />
  );
}

function DepartmentModalContent({
  loading = false,
  onClose,
  onSubmit,
  department = null,
}: Omit<DepartmentModalProps, "open">) {
  const [name, setName] = useState(department?.name ?? "");
  const [description, setDescription] = useState(department?.description ?? "");
  const [categories, setCategories] = useState<CategoryDraft[]>(() =>
    (department?.serviceCategories ?? []).map((category) =>
      createCategoryDraft(category),
    ),
  );
  const [error, setError] = useState("");

  function updateCategory(
    key: string,
    field: "name" | "description",
    value: string,
  ) {
    setCategories((currentCategories) =>
      currentCategories.map((category) =>
        category.key === key ? { ...category, [field]: value } : category,
      ),
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError("");

      const trimmedName = name.trim();
      const trimmedDescription = description.trim();

      if (trimmedName.length < 2) {
        setError("O nome da secretaria deve ter pelo menos 2 caracteres.");
        return;
      }

      if (trimmedName.length > 120) {
        setError("O nome deve ter no máximo 120 caracteres.");
        return;
      }

      if (trimmedDescription.length > 500) {
        setError("A descrição deve ter no máximo 500 caracteres.");
        return;
      }

      const normalizedNames = new Set<string>();
      const preparedCategories: DepartmentCategoryInput[] = [];

      for (const [index, category] of categories.entries()) {
        const categoryName = category.name.trim().replace(/\s+/g, " ");
        const categoryDescription = category.description.trim();

        if (categoryName.length < 2) {
          setError(
            `O nome da categoria ${index + 1} deve ter pelo menos 2 caracteres.`,
          );
          return;
        }

        if (categoryName.length > 120) {
          setError(
            `O nome da categoria ${index + 1} deve ter no máximo 120 caracteres.`,
          );
          return;
        }

        if (categoryDescription.length > 500) {
          setError(
            `A descrição da categoria ${index + 1} deve ter no máximo 500 caracteres.`,
          );
          return;
        }

        const normalizedName = normalizeCategoryName(categoryName);

        if (normalizedName === "outros") {
          setError(
            "A categoria “Outros” é criada pelo sistema e fica reservada para triagem manual.",
          );
          return;
        }

        if (normalizedNames.has(normalizedName)) {
          setError(
            `A categoria “${categoryName}” foi informada mais de uma vez.`,
          );
          return;
        }

        normalizedNames.add(normalizedName);
        preparedCategories.push({
          ...(category.id && { id: category.id }),
          name: categoryName,
          description: categoryDescription || null,
        });
      }

      await onSubmit({
        name: trimmedName,
        description: trimmedDescription,
        categories: preparedCategories,
      });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Erro ao salvar secretaria",
      );
    }
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="department-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-3xl animate-[fadeIn_0.25s_ease-out] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="department-modal-title"
              className="text-2xl font-bold text-slate-800"
            >
              {department ? "Editar secretaria" : "Cadastrar secretaria"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {department
                ? "Atualize a secretaria e as categorias de serviços atendidas."
                : "Cadastre a secretaria e suas categorias de serviços."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fechar modal"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="department-name"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Nome da secretaria
            </label>

            <input
              id="department-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={loading}
              maxLength={120}
              autoFocus
              placeholder="Ex: Secretaria Municipal de Obras"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {name.length}/120
            </p>
          </div>

          <div>
            <label
              htmlFor="department-description"
              className="mb-1 block text-sm font-semibold text-slate-700"
            >
              Descrição
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>

            <textarea
              id="department-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={loading}
              maxLength={500}
              rows={5}
              placeholder="Descreva as responsabilidades desta secretaria."
              className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {description.length}/500
            </p>
          </div>

          <section className="border-t border-slate-200 pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-700">
                  Categorias de serviços
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  O cidadão verá estas opções e a solicitação será encaminhada
                  automaticamente para esta Secretaria.
                </p>
              </div>

              <button
                type="button"
                disabled={loading || categories.length >= 50}
                onClick={() =>
                  setCategories((currentCategories) => [
                    ...currentCategories,
                    createCategoryDraft(),
                  ])
                }
                className="shrink-0 rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                + Adicionar categoria
              </button>
            </div>

            {categories.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                Nenhuma categoria cadastrada. Use “Adicionar categoria” para
                incluir os serviços atendidos por esta Secretaria.
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {categories.map((category, index) => (
                  <div
                    key={category.key}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-700">
                        Categoria {index + 1}
                      </p>

                      <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                          setCategories((currentCategories) =>
                            currentCategories.filter(
                              (currentCategory) =>
                                currentCategory.key !== category.key,
                            ),
                          )
                        }
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        Remover
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`category-name-${category.key}`}
                          className="mb-1 block text-xs font-semibold text-slate-600"
                        >
                          Nome da categoria
                        </label>

                        <input
                          id={`category-name-${category.key}`}
                          value={category.name}
                          onChange={(event) =>
                            updateCategory(
                              category.key,
                              "name",
                              event.target.value,
                            )
                          }
                          disabled={loading}
                          maxLength={120}
                          placeholder="Ex: Manutenção de vias"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`category-description-${category.key}`}
                          className="mb-1 block text-xs font-semibold text-slate-600"
                        >
                          Descrição (opcional)
                        </label>

                        <textarea
                          id={`category-description-${category.key}`}
                          value={category.description}
                          onChange={(event) =>
                            updateCategory(
                              category.key,
                              "description",
                              event.target.value,
                            )
                          }
                          disabled={loading}
                          maxLength={500}
                          rows={2}
                          placeholder="Ex: Tapa-buracos e recuperação do asfalto"
                          className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-green-600 focus:ring-4 focus:ring-green-100 disabled:opacity-60"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-4 rounded-2xl bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">
              “Outros” é uma opção criada automaticamente pelo sistema. As
              solicitações dessa opção permanecem com o gestor para triagem
              manual.
            </p>
          </section>

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-2xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoadingSpinner
                  size="sm"
                  tone="light"
                  label="Salvando Secretaria"
                />
              ) : department ? (
                "Salvar alterações"
              ) : (
                "Cadastrar"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
