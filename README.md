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

## Endereços do Urbanize PDS

O ambiente acadêmico já está publicado:

| Serviço | Endereço atual |
| --- | --- |
| Painel web | [urbanize-pds-painelweb.vercel.app](https://urbanize-pds-painelweb.vercel.app) |
| Backend | [urbanize-pds-backend.onrender.com](https://urbanize-pds-backend.onrender.com) |

### Sugestões de domínio para uma VPS

| Cenário | Painel web | Backend |
| --- | --- | --- |
| O grupo já possui um domínio | `urbanize-pds.seudominio.com.br` | `api-urbanize-pds.seudominio.com.br` |
| O grupo prefere registrar um domínio para o PDS | `urbanize-pds.com.br` | `api.urbanize-pds.com.br` |

Os nomes acima são sugestões. A disponibilidade do domínio não foi verificada e nenhum desses endereços foi configurado para a VPS.

Se o grupo optar pela VPS, aponte os nomes escolhidos para o servidor, configure HTTPS e ajuste no painel: `PANEL_ORIGIN` para a origem do painel e `API_URL` e `REALTIME_URL` para os endereços do backend acadêmico. Use banco e credenciais próprios do ambiente da VPS. Valide o login e o fluxo de solicitações antes de divulgar a nova URL.

Registre relatórios individuais e correções conforme `docs/TESTES.md`. Esta cópia não possui links de distribuição em lojas.
