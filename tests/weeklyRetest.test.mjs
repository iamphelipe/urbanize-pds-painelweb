import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);

function loadModule(path, dependencies = {}, fetchMock) {
  const filename = path.endsWith(".ts") || path.endsWith(".tsx") ? path : path + ".ts";
  const { outputText } = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  const testModule = { exports: {} };
  const getModule = (id) => {
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    if (id.startsWith("@/")) return loadModule(resolve("src", id.slice(2)), dependencies, fetchMock);
    if (id.startsWith(".")) return loadModule(resolve(dirname(filename), id), dependencies, fetchMock);
    return require(id);
  };
  new Function("module", "exports", "require", "fetch", outputText)(testModule, testModule.exports, getModule, fetchMock);
  return testModule.exports;
}

const dates = loadModule("src/validators/birthDateValidator.ts");
const apiValidators = loadModule("src/validators/apiValidator.ts");

test("DF03: API do painel rejeita nascimento futuro e datas inexistentes", () => {
  for (const birthDate of ["2030-05-10", "9999-12-31", "2025-02-29", "2000-02-30"]) {
    const parsed = apiValidators.userUpdateSchema.safeParse({ birthDate });
    assert.equal(parsed.success, false);
    assert.equal(parsed.error.issues[0].path[0], "birthDate");
  }
  assert.equal(apiValidators.userUpdateSchema.safeParse({ birthDate: "2000-02-29" }).success, true);
  assert.equal(apiValidators.userUpdateSchema.safeParse({ name: "Nome atualizado" }).success, true);
  assert.equal(dates.birthDateSchema.safeParse(dates.birthDateToday()).success, true);
  assert.equal(dates.birthDateToday(new Date("2026-11-14T01:00:00Z")), "2026-11-13");
});

test("DF03: PATCH do usuário recusa o valor do relatório antes de encaminhar ao backend", async () => {
  let forwarded = 0;
  const { PATCH } = loadModule("src/app/api/users/[userId]/route.ts", {
    "next/server": { NextResponse: { json: (body, init) => Response.json(body, init) } },
    "@/lib/apiSecurity": {
      requireValidOrigin: async () => null,
      requireAuthToken: async () => ({ token: "local-token" }),
      parseBackendResponse: async (response) => response.json(),
    },
  }, async () => { forwarded++; return Response.json({}); });
  const response = await PATCH(new Request("https://panel.test/api/users/aaa", {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ birthDate: "2030-05-10" }),
  }), { params: Promise.resolve({ userId: "c645b3e1-ffdc-4f44-9854-54ec87388e7d" }) });
  assert.equal(response.status, 400);
  const data = await response.json();
  assert.match(data.message, /futuro/);
  assert.equal(data.errors[0].field, "birthDate");
  assert.equal(forwarded, 0);
});

test("DF03: edição preserva a data salva e limita o calendário ao dia atual", () => {
  const { EditUserModal } = loadModule("src/components/EditUserModal.tsx", {
    "@/components/LoadingSpinner": { LoadingSpinner: () => null },
  });
  const html = renderToStaticMarkup(React.createElement(EditUserModal, {
    open: true, user: { id: "user", name: "Usuário de teste", phone: "62999999999", birthDate: "2000-02-29T00:00:00.000Z" },
    onClose() {}, async onSubmit() {},
  }));
  const dateInput = html.match(/<input[^>]*type="date"[^>]*>/)?.[0];
  assert.ok(dateInput);
  assert.match(dateInput, new RegExp('max="' + dates.birthDateToday() + '"'));
  assert.match(dateInput, /value="2000-02-29"/);
});

function renderDetails(executor = false, withActor = true, historyOverride) {
  const request = {
    id: "request", description: "Roçagem do teste", status: "ASSIGNED_TO_EXECUTOR",
    priority: "NORMAL", categoryName: "Roçagem", street: "Rua 38",
    district: "Marista", city: "Goiânia", state: "GO",
    latitude: -16, longitude: -49, createdAt: "2026-11-01T12:00:00.000Z",
  };
  const history = historyOverride ?? [{
    id: "entry", description: "Prioridade alterada de NORMAL para HIGH.",
    createdAt: "2026-11-04T16:46:31.000Z",
    changedBy: withActor ? { id: "actor", name: "Gestor responsável pelo teste", role: "MANAGER" } : null,
  }];
  const mocks = {
    react: { ...React, use: () => ({ id: "request" }) },
    "next/navigation": { useRouter: () => ({ replace() {} }) },
    "next/link": { __esModule: true, default: ({ children, ...props }) => React.createElement("a", props, children) },
    "@/store/authStore": { useAuthStore: selector => selector({ user: { id: "admin", role: "ADMIN" } }) },
    "@/store/dashboardNoticeStore": { useDashboardNoticeStore: () => () => {} },
    "@tanstack/react-query": {
      useQuery: ({ queryKey }) => ({
        data: queryKey[0].includes("history") ? history : queryKey[0] === "executors" ? { data: [] } : request,
        isLoading: false, isError: false,
      }),
      useQueryClient: () => ({ invalidateQueries() {} }),
      useMutation: () => ({ isPending: false, isError: false, mutate() {} }),
    },
    "@/services/serviceRequestService": {},
    "@/services/executorService": {},
    "@/lib/mediaUrl": { getAuthenticatedMediaUrl: value => value },
  };
  for (const name of [
    "CompletionExecutionDetails", "LoadingSpinner", "ServiceRequestRoutesButton", "ConfirmModal",
    "AbuseReportCard", "ReturnToManagerCard", "ForwardToDepartmentCard", "CompletionReviewActions", "DepartmentExecutionActions",
  ]) mocks["@/components/" + name] = { [name]: () => null };

  const { default: Page } = loadModule(`src/app/dashboard/${executor ? "assigned-requests" : "requests"}/[id]/page.tsx`, mocks);
  return renderToStaticMarkup(React.createElement(Page, { params: Promise.resolve({ id: "request" }) }));
}

for (const executor of [false, true]) {
  test(`DF02: detalhe ${executor ? "do executor" : "gerencial"} mostra responsável e data da alteração`, () => {
    const html = renderDetails(executor);
    assert.match(html, /Responsável: Gestor responsável pelo teste/);
    assert.match(html, /04\/11\/2026/);
    assert.match(html, /Prioridade alterada de/);
  });
}

test("DF02: histórico automático ou antigo sem ator não recebe um responsável inventado", () => {
  assert.match(renderDetails(false, false), /Não informado \(registro automático ou antigo\)/);
});

for (const executor of [false, true]) {
  test(`D4-01: histórico ${executor ? "do executor" : "gerencial"} traduz prioridades e mostra cada mudança uma vez`, () => {
    const events = [
      ["NORMAL", "HIGH", "Normal", "Alta"],
      ["HIGH", "NORMAL", "Alta", "Normal"],
      ["LOW", "URGENT", "Baixa", "Urgente"],
    ].map(([from, to, fromLabel, toLabel], index) => ({
      id: "priority-" + index,
      description: `Prioridade alterada de ${from} para ${to}.`,
      // O backend inclui a mesma mensagem na observação; comparar depois de traduzir.
      note: index === 1
        ? `Prioridade alterada de ${fromLabel} para ${toLabel}.`
        : `Prioridade alterada de ${from} para ${to}.`,
      createdAt: `2026-11-04T16:46:${31 + index}.000Z`,
      changedBy: { name: "Secretária de teste" },
    }));
    const html = renderDetails(executor, true, events);
    for (const text of [
      "Prioridade alterada de Normal para Alta.",
      "Prioridade alterada de Alta para Normal.",
      "Prioridade alterada de Baixa para Urgente.",
    ]) assert.equal(html.split(text).length - 1, 1, text);
    assert.doesNotMatch(html, /\b(?:NORMAL|HIGH|LOW|URGENT)\b/);
    assert.equal(html.split("Responsável: Secretária de teste").length - 1, 3);
  });
}

test("D4-01: executor preserva eventos separados, observações diferentes, autoria e datas", () => {
  const events = [
    {
      id: "first", description: "Prioridade alterada de NORMAL para HIGH.",
      note: "Atendimento antecipado por risco no local.",
      createdAt: "2026-11-04T16:46:31.000Z", changedBy: { name: "Gestor de teste" },
    },
    {
      id: "second", description: "Prioridade alterada de NORMAL para HIGH.",
      createdAt: "2026-11-05T16:46:31.000Z", changedBy: { name: "Secretária de teste" },
    },
    {
      id: "status", description: "Status alterado de IN_PROGRESS para WAITING_DEPARTMENT_VALIDATION.",
      note: "Validação PENDING.",
      createdAt: "2026-11-06T16:46:31.000Z", changedBy: null,
    },
  ];
  const html = renderDetails(true, true, events);
  assert.equal(html.split("Prioridade alterada de Normal para Alta.").length - 1, 2);
  assert.match(html, /Atendimento antecipado por risco no local\./);
  assert.match(html, /Validação Pendente\./);
  assert.doesNotMatch(html, /\b(?:IN_PROGRESS|WAITING_DEPARTMENT_VALIDATION|PENDING)\b/);
  for (const expected of ["Gestor de teste", "Secretária de teste", "04/11/2026", "05/11/2026", "06/11/2026", "Não informado (registro automático ou antigo)"]) {
    assert.ok(html.includes(expected), expected);
  }
});

test("Relatório 3 / DEF01: nascimento não aceita futuro, datas inexistentes ou mais de 120 anos", () => {
  const { profileFormSchema } = loadModule("src/validators/profileValidator.ts");
  for (const birthDate of ["0001-01-01", "1800-01-01", "1900-02-29", "2030-05-10"]) {
    for (const parsed of [
      dates.birthDateSchema.safeParse(birthDate),
      profileFormSchema.safeParse({ name: "Pessoa de teste", phone: "", birthDate }),
      apiValidators.userUpdateSchema.safeParse({ birthDate }),
    ]) assert.equal(parsed.success, false, birthDate);
  }
  const minimum = dates.birthDateMinimum();
  assert.equal(dates.birthDateSchema.safeParse(minimum).success, true);
  const previous = new Date(minimum + "T00:00:00.000Z");
  previous.setUTCDate(previous.getUTCDate() - 1);
  assert.equal(dates.birthDateSchema.safeParse(previous.toISOString().slice(0, 10)).success, false);
  assert.equal(dates.birthDateMinimum(new Date("2026-11-14T01:00:00Z")), "1906-11-13");
  assert.equal(dates.birthDateMinimum(new Date("2020-02-29T12:00:00Z")), "1900-03-01");
  assert.equal(profileFormSchema.safeParse({ name: "Pessoa de teste", phone: "", birthDate: "" }).success, true);
});

test("Relatório 3 / DEF01: proxy do próprio perfil rejeita nascimento antigo sem encaminhar", async () => {
  let forwarded = 0;
  const { PATCH } = loadModule("src/app/api/profile/route.ts", {
    "next/server": { NextResponse: { json: (body, init) => Response.json(body, init) } },
    "@/lib/apiSecurity": {
      requireValidOrigin: async () => null,
      requireAuthToken: async () => ({ token: "local-token" }),
      parseBackendResponse: async response => response.json(),
    },
  }, async () => { forwarded++; return Response.json({}); });
  const response = await PATCH(new Request("https://panel.test/api/profile", {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Pessoa de teste", phone: "", birthDate: "1800-01-01" }),
  }));
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.ok(body.errors.some(issue => issue.field === "birthDate" && issue.message.includes("120")));
  assert.equal(forwarded, 0);
});

const profileMocks = {
  "@/components/LoadingSpinner": { LoadingSpinner: () => null },
  "@/services/profileService": {},
  "next/navigation": { useRouter: () => ({ replace() {} }) },
  "@/store/authStore": { useAuthStore: selector => selector({ setAuth() {}, clearAuth() {} }) },
  "@tanstack/react-query": {
    useQueryClient: () => ({ setQueryData() {}, clear() {} }),
    useMutation: () => ({ isPending: false, isError: false, error: null, reset() {}, mutate() {} }),
  },
};

test("Relatório 3 / DEF01 e DEF02: Seus dados limita o calendário e oferece atalho à troca de e-mail", () => {
  const { PersonalDataForm } = loadModule("src/components/profile/PersonalDataForm.tsx", {
    ...profileMocks,
    "react-hook-form": { useForm: () => ({ register: name => ({ name }), handleSubmit: () => () => {}, formState: { errors: {}, isDirty: false } }) },
  });
  const render = role => renderToStaticMarkup(React.createElement(PersonalDataForm, {
    profile: { name: "Pessoa de teste", email: "current@test.local", role, phone: null, birthDate: null },
  }));
  const html = render("EXECUTOR");
  const dateInput = html.match(/<input[^>]*type="date"[^>]*>/)?.[0];
  assert.ok(dateInput);
  assert.ok(dateInput.includes(`min="${dates.birthDateMinimum()}"`));
  assert.ok(dateInput.includes(`max="${dates.adultBirthDateMaximum()}"`));
  assert.match(html, /href="#profile-email-change"/);
  assert.doesNotMatch(render("ADMIN"), /href="#profile-email-change"/);
});

test("Relatório 3 / DEF02: troca de e-mail informa destino e campos dos dois códigos", () => {
  for (const requested of ["", "new@test.local"]) {
    let stateIndex = 0;
    const { EmailChangeForm } = loadModule("src/components/profile/EmailChangeForm.tsx", {
      ...profileMocks,
      react: { ...React, useState: initial => [["", "", requested][stateIndex++] ?? initial, () => {}] },
    });
    const html = renderToStaticMarkup(React.createElement(EmailChangeForm, { currentEmail: "current@test.local" }));
    assert.match(html, /id="profile-email-change"/);
    assert.match(html, /current@test\.local/);
    assert.match(html, /caixa de entrada/);
    assert.match(html, /spam/);
    if (requested) {
      assert.match(html, /new@test\.local/);
      assert.match(html, /name="currentEmailCode"/);
      assert.match(html, /name="code"/);
      assert.match(html, /10 minutos/);
    } else {
      assert.match(html, /Novo e-mail/);
      assert.match(html, /Senha atual/);
      assert.match(html, /Enviar códigos/);
    }
  }
});

test("Urbanize 4 / DEF04: cadastro de gestor recusa menos de 3 caracteres no proxy", () => {
  for (const name of ["", " ", "ab", " ab "]) {
    assert.equal(apiValidators.managerCreateSchema.shape.name.safeParse(name).success, false, name);
  }
  assert.equal(apiValidators.managerCreateSchema.shape.name.parse(" Ana "), "Ana");
});

test("Urbanize 4 / DEF04: formulário de gestor recusa dois caracteres e envia nome válido", async () => {
  for (const name of ["ab", "Ana"]) {
    const states = [name, "new@test.local", "PdsRetesteNome!2026", "PdsRetesteNome!2026", "", "52998224725", "", "c645b3e1-ffdc-4f44-9854-54ec87388e7d", "", "", ""];
    let index = 0, submitted = null;
    const { CreateManagerModal } = loadModule("src/components/CreateManagerModal.tsx", {
      react: { ...React, useState: () => { const i = index++; return [states[i], value => { states[i] = value; }]; }, useEffect() {} },
      "@/components/LoadingSpinner": { LoadingSpinner: () => null },
      "@tanstack/react-query": { useQuery: () => ({ data: { municipalities: [], pagination: { total: 0 } } }) },
      "@/services/municipalityService": {},
    });
    const element = CreateManagerModal({ open: true, onClose() {}, async onSubmit(data) { submitted = data; } });
    const content = element.type(element.props);
    const findForm = node => !node || typeof node !== "object" ? null : node.type === "form" ? node : React.Children.toArray(node.props?.children).map(findForm).find(Boolean);
    const form = findForm(content);
    assert.ok(form);
    await form.props.onSubmit({ preventDefault() {} });
    if (name === "ab") {
      assert.equal(submitted, null);
      assert.match(states[10], /pelo menos 3 caracteres/);
    } else assert.equal(submitted.name, "Ana");
  }
});

test("Bateria 6 / DF02: perfil rejeita menor de idade e aceita data no limite", () => {
  const { profileFormSchema } = loadModule("src/validators/profileValidator.ts");
  const base = { name: "Pessoa de Teste", phone: "" };
  assert.equal(profileFormSchema.safeParse({ ...base, birthDate: dates.birthDateToday() }).success, false);
  assert.equal(profileFormSchema.safeParse({ ...base, birthDate: dates.adultBirthDateMaximum() }).success, true);
  assert.equal(profileFormSchema.safeParse({ ...base, birthDate: "" }).success, true);
  assert.equal(dates.adultBirthDateMaximum(new Date("2024-02-29T12:00:00Z")), "2006-02-28");
});

test("Bateria 6 / DEF03: Gestor vê as solicitações encaminhadas e os status zerados", () => {
  const { ManagerStatusChart } = loadModule("src/components/dashboard/ManagerStatusChart.tsx");
  const html = renderToStaticMarkup(React.createElement(ManagerStatusChart, {
    breakdown: [
      { status: "FORWARDED_TO_DEPARTMENT", total: 3 },
      { status: "WAITING_DEPARTMENT_VALIDATION", total: 0 },
    ],
  }));
  assert.match(html, /Encaminhada à Secretaria<\/span><span[^>]*>3<\/span>/);
  assert.match(html, /Aguardando validação da Secretaria<\/span><span[^>]*>0<\/span>/);
});

test("cadastro de gestor identifica o campo inválido sem chamar o backend", async () => {
  const forwarded = [];
  const { POST } = loadModule("src/app/api/users/managers/route.ts", {
    "next/server": { NextResponse: { json: (body, init) => Response.json(body, init) } },
    "@/lib/apiSecurity": {
      requireValidOrigin: async () => null,
      requireAuthToken: async () => ({ token: "local-token" }),
      parseBackendResponse: async (response) => response.json(),
    },
  }, async (_url, init) => {
    forwarded.push(JSON.parse(init.body));
    return Response.json({ ok: true }, { status: 201 });
  });

  const valid = {
    name: "Gestor Teste",
    email: "gestor@pds.test",
    password: "Senha exclusiva de teste",
    cpf: "52998224725",
    municipalityId: "c645b3e1-ffdc-4f44-9854-54ec87388e7d",
    birthDate: "1998-05-13",
  };
  const submit = (body) => POST(new Request("https://panel.test/api/users/managers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));

  for (const [field, value, message] of [
    ["municipalityId", "identificador-inválido", /prefeitura/],
    ["birthDate", "13/05/1998", /data de nascimento/],
    ["email", "gestor@pds", /e-mail/],
  ]) {
    const response = await submit({ ...valid, [field]: value });
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.match(body.message, message);
    assert.deepEqual(body.errors.map((issue) => issue.field), [field]);
  }
  assert.deepEqual(forwarded, []);
  assert.equal((await submit(valid)).status, 201);
  assert.deepEqual(forwarded, [valid]);
});

test("Sinalizações de abuso abre pelo proxy somente para o Admin", () => {
  const { NextRequest } = require("next/server");
  const { proxy } = loadModule("src/proxy.ts");
  const url = "https://painel.example.test/dashboard/abuse-reports";
  const visit = (role) => proxy(new NextRequest(url, {
    headers: role ? { cookie: `urbanize_role=${role}` } : {},
  }));
  assert.equal(visit("ADMIN").headers.get("location"), null);
  assert.equal(visit("ADMIN").headers.get("cache-control"), "no-store");
  for (const [role, path] of Object.entries({
    MANAGER: "/dashboard",
    DEPARTMENT_MANAGER: "/dashboard/requests",
    EXECUTOR: "/dashboard/assigned-requests",
  })) {
    assert.equal(new URL(visit(role).headers.get("location")).pathname, path);
  }
  assert.equal(new URL(visit().headers.get("location")).pathname, "/login");
});

test("Senha temporária não publica sessão comum e redireciona o painel para a troca", async () => {
  const { NextRequest, NextResponse } = require("next/server");
  const authCookies = loadModule("src/lib/authCookies.ts");
  const stored = new Map();
  const { POST } = loadModule("src/app/api/auth/login/route.ts", {
    "@/lib/validateOrigin": { isValidOrigin: async () => true },
    "next/headers": {
      cookies: async () => ({
        set(name, value) { stored.set(name, value); },
        delete(name) { stored.delete(name); },
      }),
    },
    "next/server": { NextResponse },
  }, async () => Response.json({ passwordChangeRequired: true, ticket: "limited-token" }));

  const response = await POST(new Request("https://painel.example.test/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "executor@example.test", password: "example-temp-password" }),
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { passwordChangeRequired: true });
  assert.equal(stored.get(authCookies.TEMPORARY_PASSWORD_COOKIE), "limited-token");
  assert.equal(stored.has(authCookies.ACCESS_TOKEN_COOKIE_NAME), false);
  assert.equal(stored.has(authCookies.ROLE_COOKIE_NAME), false);

  const { proxy } = loadModule("src/proxy.ts");
  const redirected = proxy(new NextRequest("https://painel.example.test/dashboard/users", {
    headers: { cookie: `${authCookies.TEMPORARY_PASSWORD_COOKIE}=limited-token` },
  }));
  assert.equal(new URL(redirected.headers.get("location")).pathname, "/trocar-senha");
});
