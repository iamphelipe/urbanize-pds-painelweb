# Testes de Software — Urbanize PDS

Versão inicial: `v1.0.0-pds`. Execute os testes apenas no ambiente acadêmico, usando contas e dados fictícios.

## Registro individual

- Autor e data:
- Versão/commit e ambiente:
- Perfil de usuário:
- Identificador e funcionalidade:
- Pré-condições e dados usados:
- Passos para reprodução:
- Resultado esperado:
- Resultado observado:
- Situação: aprovado / reprovado / bloqueado.
- Gravidade, evidências e sugestão:

## Correções

Crie uma issue por problema. Vincule o pull request à issue. Após a correção, repita o cenário e registre o resultado e o commit. Publique uma nova tag, por exemplo `v1.0.1-pds`, e descreva correções, testes executados e limitações conhecidas. Gere site e aplicativo usando os serviços acadêmicos correspondentes.

A versão inicial é uma base para avaliação e não uma declaração de ausência de falhas.

## Retestes RT-D01 e RT-D02

## RT-D01 — UF inexistente no município

- Como ADMIN, abra o cadastro ou a edição de município: Estado (UF) oferece somente as 27 siglas oficiais.
- A opção inicial exige uma seleção. Ao editar um registro antigo com `XX`, selecione uma UF válida para salvar.
- Envio direto de `XX` aos endpoints POST/PUT retorna 400 e não é encaminhado ao backend.
- UFs válidas são normalizadas para maiúsculas. A alteração apenas de status continua permitida.

## RT-D02 — Prioridade no detalhe do Executor

- Como Executor, abra uma solicitação atribuída em `/dashboard/assigned-requests/[id]`.
- Confira a prioridade no cabeçalho junto ao status: Baixa, Normal, Alta ou Urgente.
- Compare a mesma solicitação na Secretaria: o valor deve coincidir.
- O campo é informativo, sem controle de edição para o Executor.

Os testes automatizados de ambos os casos estão incluídos em `npm test`. Não é necessária alteração do aplicativo Android para essas correções.
