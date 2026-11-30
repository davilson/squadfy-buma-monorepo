# Fluxo de contribuição

## Setup local (planejado)

Pré-requisitos: Node.js LTS, pnpm (ou npm, **a definir**), acesso a um cluster Atlas de dev **ou** MongoDB local em replica set.

```bash
cp .env.example .env.local     # MONGODB_URI, BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID/SECRET, ALLOWED_GOOGLE_DOMAIN
pnpm install
pnpm db:seed                   # BU Heineken, cargos, pessoas fictícias, tabela v2026.2, casos de referência
pnpm dev
```

Mongo local com replica set (necessário para transações):
```bash
docker run -d -p 27017:27017 --name buma-mongo mongo:7 --replSet rs0
docker exec buma-mongo mongosh --eval "rs.initiate()"
```

> **Nunca** usar dados reais de salário em dev, preview ou staging. O seed é fictício.

## Branches e PRs

- Trunk-based: branches curtas a partir de `main` (`feat/…`, `fix/…`, `chore/…`, `docs/…`).
- PR obrigatório para `main`; preview do Amplify gerado automaticamente.
- `staging` recebe o que vai para homologação com o Diretor da BU antes de produção (promoção por merge ou fast-forward, **a definir**).
- Commits no padrão Conventional Commits.

## Checklist do PR

- [ ] `pnpm lint && pnpm typecheck && pnpm test` passam
- [ ] Regra de cálculo nova ou alterada tem teste unitário e, se afeta preço, caso de referência
- [ ] Serviço novo grava auditoria e checa permissão
- [ ] Teste de permissão cobrindo todos os perfis (inclusive "não retorna salário")
- [ ] Nenhum `float` para dinheiro, nenhum delete em coleção financeira
- [ ] Textos de UI em pt-BR seguindo o [framework de mensagens](../business-context/MESSAGING_FRAMEWORK.md)
- [ ] ADR criado ou atualizado se houver decisão de arquitetura

## CI (GitHub Actions)

`ci.yml` em PR e push para `main`/`staging`:
1. Install com cache
2. Lint (inclui regras de fronteira entre camadas)
3. Typecheck
4. Vitest: domínio + integração (`mongodb-memory-server` em replSet) + permissões
5. Playwright E2E contra build local (fluxos críticos) — em PR para `main`

## Testes

| Tipo | Ferramenta | Onde | Obrigatório para |
|---|---|---|---|
| Unitário de domínio | Vitest | `src/domain/**/*.test.ts` | Toda regra de cálculo |
| Casos de referência | Vitest | `tests/fixtures/reference` | Paridade com a planilha (MyBar 2027 etc.) |
| Integração | Vitest + mongodb-memory-server | `tests/integration` | Serviços, transações, auditoria |
| Permissão | Vitest | `tests/permissions` | Toda ação/ferramenta × todo perfil |
| E2E | Playwright | `tests/e2e` | Login, proposta → aprovação → ganha → parcelas, importação |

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
