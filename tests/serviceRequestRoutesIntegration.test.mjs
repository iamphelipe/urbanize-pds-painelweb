import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function readSource(path) {
  return readFileSync(path, "utf8");
}

test("estrutura: o popup conecta o botão às coordenadas da solicitação selecionada", () => {
  const mapSource = readSource(
    "src/components/map/ServiceRequestsMap.tsx",
  );

  assert.match(
    mapSource,
    /<ServiceRequestRoutesButton\s+latitude=\{request\.latitude\}\s+longitude=\{request\.longitude\}/,
  );
});

test("estrutura: o mapa mantém os marcadores e o link de detalhes", () => {
  const mapSource = readSource(
    "src/components/map/ServiceRequestsMap.tsx",
  );

  assert.match(mapSource, /requests\.map\(\(request\) => \(/);
  assert.match(
    mapSource,
    /<RequestMarker key=\{request\.id\} request=\{request\} \/>/,
  );
  assert.match(mapSource, /Ver detalhes da solicitação/);
});

test("estrutura: o link externo mantém as proteções de navegação", () => {
  const buttonSource = readSource(
    "src/components/ServiceRequestRoutesButton.tsx",
  );

  assert.match(buttonSource, /<a\s+href=\{route\.url\}/);
  assert.match(buttonSource, /target="_blank"/);
  assert.match(buttonSource, /rel="noopener noreferrer"/);
  assert.doesNotMatch(buttonSource, /window\.open/);
  assert.doesNotMatch(buttonSource, /pop-up bloqueado|popup bloqueado/i);
});

test("estrutura: o proxy mantém o mapa restrito a ADMIN e MANAGER", () => {
  const proxySource = readSource("src/proxy.ts");
  const roleBlocks = Object.fromEntries(
    ["ADMIN", "MANAGER", "DEPARTMENT_MANAGER", "EXECUTOR"].map((role) => {
      const match = proxySource.match(
        new RegExp(`${role}: \\[([\\s\\S]*?)\\n  \\]`),
      );

      assert.ok(match, `Bloco de permissões não encontrado para ${role}`);

      return [role, match[1]];
    }),
  );

  assert.match(roleBlocks.ADMIN, /"\/dashboard\/map"/);
  assert.match(roleBlocks.MANAGER, /"\/dashboard\/map"/);
  assert.doesNotMatch(roleBlocks.DEPARTMENT_MANAGER, /"\/dashboard\/map"/);
  assert.doesNotMatch(roleBlocks.EXECUTOR, /"\/dashboard\/map"/);
});
