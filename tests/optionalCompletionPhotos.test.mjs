import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

function loadRoute({ authenticated = true, validOrigin = true } = {}) {
  const forwarded = [];
  const source = readFileSync(new URL('../src/app/api/service-requests/[id]/complete/route.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const testModule = { exports: {} };
  new Function('module', 'exports', 'require', 'fetch', outputText)(testModule, testModule.exports, (id) => {
    if (id === 'next/server') return { NextResponse: { json: (body, init) => Response.json(body, init) } };
    if (id === '@/lib/apiSecurity') return {
      requireValidOrigin: async () => validOrigin ? null : new Response(null, { status: 403 }),
      requireAuthToken: async () => authenticated ? { token: 'test-token' } : { response: new Response(null, { status: 401 }) },
      parseBackendResponse: async (response) => response.json(),
    };
    if (id === '@/validators/apiValidator') return {
      uuidSchema: { safeParse: (value) => ({ success: value === '11111111-1111-4111-8111-111111111111' }) },
      validationErrorResponse: () => Response.json({ message: 'Dados inválidos' }, { status: 400 }),
    };
    throw new Error(`Unexpected dependency: ${id}`);
  }, async (url, init) => {
    forwarded.push({ url, ...init });
    return Response.json({ status: 'WAITING_DEPARTMENT_VALIDATION' });
  });
  return { ...testModule.exports, forwarded };
}

const params = { params: Promise.resolve({ id: '11111111-1111-4111-8111-111111111111' }) };
function request(device, count = 0) {
  const body = new FormData();
  for (let i = 0; i < count; i++) body.append('photos', new Blob(['photo'], { type: 'image/jpeg' }), `photo-${i}.jpg`);
  return new Request('https://panel.test/api/service-requests/id/complete', {
    method: 'PATCH', headers: { 'user-agent': device === 'mobile' ? 'iPhone Mobile' : 'Desktop browser' }, body,
  });
}

for (const device of ['desktop', 'mobile']) {
  test(`${device} pode concluir sem fotos e encaminha formulário vazio`, async () => {
    const route = loadRoute();
    const response = await route.PATCH(request(device), params);
    assert.equal(response.status, 200);
    assert.equal(route.forwarded.length, 1);
    assert.equal(route.forwarded[0].body.getAll('photos').length, 0);
    assert.equal(route.forwarded[0].headers.Authorization, 'Bearer test-token');
  });
}

test('celular continua encaminhando as fotos opcionais', async () => {
  const route = loadRoute();
  assert.equal((await route.PATCH(request('mobile', 1), params)).status, 200);
  assert.equal(route.forwarded[0].body.getAll('photos').length, 1);
});

test('anexos continuam restritos ao celular', async () => {
  const route = loadRoute();
  assert.equal((await route.PATCH(request('desktop', 1), params)).status, 403);
  assert.equal(route.forwarded.length, 0);
});

test('sem fotos continua exigindo autenticação, origem válida e ID válido', async () => {
  for (const [config, expected] of [[{ authenticated: false }, 401], [{ validOrigin: false }, 403]]) {
    const route = loadRoute(config);
    assert.equal((await route.PATCH(request('desktop'), params)).status, expected);
    assert.equal(route.forwarded.length, 0);
  }
  const route = loadRoute();
  assert.equal((await route.PATCH(request('desktop'), { params: Promise.resolve({ id: 'invalid' }) })).status, 400);
  assert.equal(route.forwarded.length, 0);
});
