# Fluxo de contribuição

## Setup local

Pré-requisitos: Node.js 22+ (`.nvmrc`), pnpm 10 (`packageManager` no `package.json`), Docker.

```bash
cp .env.example .env.local     # preencha GOOGLE_CLIENT_ID/SECRET e BOOTSTRAP_ADMIN_EMAIL; gere BETTER_AUTH_SECRET com: openssl rand -base64 32
pnpm install
pnpm db:up                     # mongo:7 em replica set rs0 (o healthcheck faz o rs.initiate); espera ficar healthy
pnpm db:seed                   # idempotente: BU Heineken + convite da primeira Diretoria geral (BOOTSTRAP_ADMIN_EMAIL)
pnpm dev                       # sobe o Mongo, depois o Next em http://localhost:3000; Ctrl+C derruba os dois
```

- `pnpm dev` = `db:up` → `next dev` (via `concurrently`) → no encerramento roda `db:down`. Os dados ficam no volume `mongo-data` (o `down` não usa `-v`).
- Só o app, com o Mongo já de pé: `pnpm dev:app`. Parar o Mongo à mão: `pnpm db:down`.
- Apagar a base local (container **e** volume `mongo-data`): `pnpm db:reset`. Depois, `pnpm db:up && pnpm db:seed` para recomeçar do zero.

- O Google OAuth client (tipo Web) precisa do redirect `{BETTER_AUTH_URL}/api/auth/callback/google`.
- Só entra quem tem convite (`user_profiles` com status `invited` ou `active`) e e-mail do domínio `ALLOWED_GOOGLE_DOMAIN`. Sem 2FA no app (emenda da ADR 0005): ative a verificação em duas etapas no Google Workspace.
- `pnpm db:indexes` sincroniza os índices declarados nos schemas.

> **Nunca** usar dados reais de salário em dev, preview ou staging. O seed é fictício.

### Teste manual do login Google (não coberto pelo E2E)

O E2E cria a sessão pelo plugin `testUtils` do Better Auth e não passa pelo consent do Google. Antes de cada release, conferir à mão:
1. Conta do domínio com convite → entra; no primeiro login o status vira "Ativo" e aparece "Primeiro acesso" na auditoria.
2. Conta do domínio sem convite → volta ao login com "Seu acesso ainda não foi liberado…".
3. Conta fora do domínio (ex.: gmail) → recusada.
4. Usuário desativado com sessão aberta → na próxima navegação volta ao login com "Seu acesso foi desativado…".

## Branches e PRs

- Trunk-based: branches curtas a partir de `main` (`feat/…`, `fix/…`, `chore/…`, `docs/…`).
- PR obrigatório para `main`; preview do Amplify gerado automaticamente.
- `staging` recebe o que vai para homologação com o Diretor da BU antes de produção (promoção por merge ou fast-forward, **a definir**).
- Commits no padrão Conventional Commits.

## Checklist do PR

- [ ] `pnpm verify` passa (lint + typecheck + testes unitários, de integração e de permissão)
- [ ] `pnpm test:e2e` passa quando o PR muda tela, auth ou fluxo
- [ ] Regra de cálculo nova ou alterada tem teste unitário e, se afeta preço, caso de referência
- [ ] Serviço novo grava auditoria e checa permissão
- [ ] Teste de permissão cobrindo todos os perfis (inclusive "não retorna salário")
- [ ] Nenhum `float` para dinheiro, nenhum delete em coleção financeira
- [ ] Textos de UI em pt-BR seguindo o [framework de mensagens](../business-context/MESSAGING_FRAMEWORK.md)
- [ ] ADR criado ou atualizado se houver decisão de arquitetura

## CI (GitHub Actions)

**Ainda não existe** (épico posterior). Até lá, `pnpm verify` e `pnpm test:e2e` rodados localmente são obrigatórios no checklist do PR. Plano para o `ci.yml`:
1. Install com cache
2. Lint (inclui regras de fronteira entre camadas)
3. Typecheck
4. Vitest: domínio + integração (`mongodb-memory-server` em replSet) + permissões
5. Playwright E2E (fluxos críticos) — em PR para `main`

## Testes

| Tipo | Ferramenta | Onde | Obrigatório para |
|---|---|---|---|
| Unitário de domínio | Vitest | `src/domain/**/*.test.ts` | Toda regra de cálculo |
| Casos de referência | Vitest | `tests/fixtures/reference` | Paridade com a planilha (MyBar 2027 etc.) |
| Integração | Vitest + mongodb-memory-server | `tests/integration` | Serviços, transações, auditoria |
| Permissão | Vitest | `tests/permissions` | Toda ação/ferramenta × todo perfil |
| E2E | Playwright | `tests/e2e` | Login, proposta → aprovação → ganha → parcelas, importação |

Comandos: `pnpm test` (unit + integração), `pnpm test:unit`, `pnpm test:int`, `pnpm test:e2e`. O E2E sobe sozinho um Mongo em memória (porta 27118) e um `next dev` isolado (porta 3100, `.next-e2e`); não toca o banco de dev. Primeira vez: `pnpm exec playwright install chromium`.

## Deploy

| Branch | Ambiente | Banco |
|---|---|---|
| PR | Preview Amplify | Atlas `preview` (dados fictícios) |
| `staging` | Homologação | Atlas `staging` (dados fictícios ou anonimizados) |
| `main` | Produção | Atlas `prod` |

- Build pelo `amplify.yml`; variáveis por ambiente no console do Amplify / Secrets Manager.
- Índices e migrações de dados: scripts idempotentes em `scripts/migrations`, executados antes do deploy (mecanismo **a definir**).
- Rollback: redeploy da build anterior no Amplify. Migrações de dados devem ser compatíveis para trás.

## Time e rituais

**TO BE COMPLETED:** quem desenvolve, quem revisa, cadência de entrega e homologação com o Diretor da BU.
