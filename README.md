# Urbanize PDS — Painel Web

Equipe: Phelipe, Alexandry, Letícia e Iury. Versão acadêmica para avaliação e correções.

Com Node.js 24 e npm 11, execute:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000. Inicie antes o backend acadêmico. A API deve apontar apenas para o ambiente de testes. O administrador inicial e a senha são gerados no backend; use o painel para criar município, secretaria, gestor e executor de demonstração.

Verificações: `npm run test`, `npm run typecheck`, `npm run lint` e `npm run build`. A compilação pode precisar baixar fontes. Para hospedar, crie um projeto independente e configure `API_URL`, `REALTIME_URL` e `PANEL_ORIGIN` com as origens acadêmicas reais. Mantenha os dados de acesso fora dos commits.

Registre relatórios individuais e correções conforme `docs/TESTES.md`. Esta cópia não possui links de distribuição em lojas.
