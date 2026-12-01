# Context: Fundação da plataforma (auth, perfis, auditoria, shell)

## Objetivo
Um usuário convidado do domínio Google Workspace da Squadfy entra com Google, vê o shell do BU Manager filtrado pelo seu perfil, e a Diretoria geral convida, altera e desativa usuários com cada mudança registrada em `audit_events` na mesma transação — tudo verificado por testes de integração, de permissão (perfil × ação) e E2E rodando localmente com `pnpm verify`.

## Escopo
**Incluído:**
1. Scaffold do app Next.js (App Router) em TypeScript `strict`, com pnpm, Tailwind CSS + shadcn/ui, tema escuro e tokens de `docs/design-context/design-system.md`, fontes Inter + JetBrains Mono.
2. Estrutura de camadas `src/app`, `src/domain`, `src/server/*` com fronteiras verificadas por `eslint-plugin-boundaries` e `import 'server-only'` em `src/server`.
3. Conexão Mongoose com cache global, helper `withTransaction`, convenções de schema (`version` para controle otimista, `archivedAt`, timestamps UTC) e Mongo local em replica set (Docker).
4. Better Auth com Google Workspace: domínio restrito, acesso só por convite, adapter MongoDB, sessão por cookie httpOnly, logout. **Sem 2FA.**
5. Perfis de domínio em `user_profiles` (fora dos claims), carregados a cada requisição por `getActor()`.
6. Autorização `can()/assert()` com a matriz completa de perfis de `permissoes-auditoria.md` declarada (inclusive ações de módulos futuros), escopada por BU.
7. Auditoria append-only (`audit_events`) com `record()` transacional e redaction de campos sensíveis.
8. Modelo `business_units` mínimo (somente leitura neste épico) + seed idempotente com BU Heineken e a primeira Diretoria geral.
9. Telas: Login; shell (sidebar + seletor de BU + menu do usuário); Usuários e acessos (listar, convidar, alterar perfil/BUs, desativar, reativar); Auditoria (listar com filtro Todas/Tela/Agente e período, paginado).
10. Erros tipados (`DomainError` com `code`) e mapeamento para mensagens pt-BR.
11. Logger pino com redaction.
12. Testes: Vitest (domínio, integração com `mongodb-memory-server` replSet, permissões) e Playwright (E2E local). Script `pnpm verify` = lint + typecheck + testes.
13. `.env.example`, `.gitignore` e atualização do `CONTRIBUTING.md` com o setup real.

**Excluído:**
- 2FA de qualquer tipo (decisão de 30/11/2026, emenda da ADR 0005).
- Deploy no AWS Amplify, `amplify.yml`, ambientes staging/preview (épico posterior).
- CI no GitHub Actions (épico posterior; até lá vale `pnpm verify` local).
- Primitivas de dinheiro `src/domain/money` (`Cents`, `Bp`, decimal.js, parse/format BRL) → épico de cadastros.
- Cadastros (pessoas, custo versionado, cargos, tabela de referência, clientes, ferramentas, **CRUD de BUs e metas**) → épico de cadastros.
- Criptografia de salário (ADR pendente) → deve ser decidida antes do épico de cadastros gravar salário real.
- Servidor MCP, plugin OAuth provider do Better Auth, `PendingAction`, `idempotencyKey`, rate limit → Fase 5.
- Exportação da auditoria (`/api/export/audit`) e demais exportações.
- Jobs/agendamentos (`/api/jobs/*`).
- Perfis Gestor e Leitura **atribuíveis** (ficam declarados na matriz, mas não aparecem no convite).
- Tema claro; telas de dashboard, propostas, alocação, projetos (itens da sidebar desses módulos não aparecem).
- Envio de e-mail de convite (o convite é registrado; a Diretoria avisa a pessoa por fora).

## Regras de Negócio
1. Login só com conta Google do domínio configurado em `ALLOWED_GOOGLE_DOMAIN`; o e-mail precisa estar verificado e terminar no domínio. — ADR 0005; permissoes-auditoria.md
2. Só entra quem tem perfil `invited` ou `active` em `user_profiles` com o mesmo e-mail; caso contrário a conta não é criada e a tela de login mostra "Seu acesso ainda não foi liberado. Peça um convite à Diretoria geral." — permissoes-auditoria.md ("acesso só por convite")
3. No primeiro login, o perfil passa de `invited` para `active` e é vinculado ao usuário do Better Auth. — decisão de spec (30/11/2026)
4. Perfil `deactivated` não entra; ao desativar, todas as sessões do usuário são revogadas imediatamente. — ADR 0005 ("revogação de perfil imediata")
5. Perfil e BUs são lidos do banco a cada requisição; nunca do token/cookie. — ADR 0005
6. Somente a Diretoria geral convida, altera perfil/BUs, desativa e reativa usuários e vê a tela Usuários e acessos. — permissoes-auditoria.md
7. Perfis atribuíveis no MVP: Diretoria geral (`general_director`) e Diretor da BU (`bu_director`). Diretor da BU precisa de ao menos uma BU; Diretoria geral enxerga todas as BUs. — permissoes-auditoria.md; business-context/index.md (decisão 5)
8. Não é possível desativar a si mesmo nem rebaixar/desativar a última Diretoria geral ativa. — decisão de spec (30/11/2026), para não trancar o sistema
9. Usuário nunca é apagado: desativação grava `archivedAt`/`status: deactivated` e pode ser revertida. — ADR 0008 ("nada é apagado"); regra crítica 7
10. Toda escrita (convite, alteração, desativação, reativação, ativação no primeiro login) grava `audit_events` na mesma transação, com `origin: 'screen'`, `before` e `after`. — ADR 0009
11. Auditoria: Diretoria geral vê todos os eventos; Diretor da BU vê os eventos das suas BUs e os próprios. Filtros: Todas / Tela / Agente e período. — permissoes-auditoria.md; ADR 0009 (escopo por BU)
12. Resposta `forbidden` não revela se o recurso existe em outra BU. — API_SPECIFICATION.md
13. Edição concorrente com `version` desatualizada falha com `conflict`. — API_SPECIFICATION.md
14. A matriz de permissões declara as 8 permissões × 4 perfis de `permissoes-auditoria.md`, para que os módulos seguintes só registrem ações. — ADR 0009
15. A sidebar mostra só módulos implementados e permitidos ao perfil. — decisão de spec (30/11/2026)

## Regras Críticas do Projeto
> Cópia integral de `docs/technical-context/briefing/critical-rules.md` (links ajustados ao caminho da session).

> Gerado por `/docs-commands:discover` em 2026-11-30. Fontes: [CLAUDE.meta.md](../../../technical-context/CLAUDE.meta.md), [index.md](../../../technical-context/index.md) e [ADRs](../../../technical-context/adr/).
> **Projeto greenfield:** as regras valem desde o primeiro commit. Este arquivo é copiado integralmente para todo `context.md`.

### Regras não-negociáveis

1. **Dinheiro nunca em float.** Valores em centavos inteiros (`Cents`), percentuais em basis points (`Bp`, 1% = 100). Cálculo com `decimal.js` em `src/domain/money`; arredondar só no resultado final. Nunca `toFixed` para lógica. Formatação BRL só na borda da UI. — [ADR 0003](../../../technical-context/adr/0003-dinheiro-em-centavos-inteiros.md)
2. **Regra de cálculo só em `src/domain/`.** Funções puras: sem I/O, sem Next, sem Mongoose. Toda fórmula tem teste unitário e, se afeta preço, caso de referência da planilha em `tests/fixtures/reference`. — [ADR 0004](../../../technical-context/adr/0004-dominio-puro-e-camada-de-servicos.md)
3. **Tudo passa pela camada de serviços.** Server Components, Server Actions e ferramentas MCP chamam `src/server/services`. Nunca importar models/repositórios em `src/app` ou `src/server/mcp`. Tela e agente usam o mesmo serviço. — [ADR 0004](../../../technical-context/adr/0004-dominio-puro-e-camada-de-servicos.md)
4. **Permissão no servidor; salário nunca vaza.** Todo serviço recebe `actor` e chama `authz.assert(...)`. DTOs de pessoa passam por `serializePerson(actor, …)`. Salário não sai do servidor sem permissão: nem em props de Client Component, nem em logs, nem em mensagens de erro, nem via MCP. — [ADR 0009](../../../technical-context/adr/0009-permissoes-no-servidor-e-auditoria.md)
5. **Toda escrita é auditada na mesma transação.** `audit_events` é append-only, com `origin: 'screen'|'agent'` e `before/after` (salário mascarado ou criptografado). — [ADR 0009](../../../technical-context/adr/0009-permissoes-no-servidor-e-auditoria.md)
6. **Operações multi-coleção usam transação.** `session.withTransaction()`, passando a `session` a todos os repositórios (ex.: proposta ganha → projeto + alocações + parcelas + auditoria). — [ADR 0002](../../../technical-context/adr/0002-mongodb-atlas-mongoose.md)
7. **Nada financeiro é editado nem apagado.** Vigências, versões enviadas, parcelas faturadas e lotes importados são imutáveis. Mudança cria nova vigência, nova versão ou reversão registrada. `archivedAt` em vez de delete; sem `deleteOne/deleteMany` em coleções financeiras. — [ADR 0008](../../../technical-context/adr/0008-versionamento-e-congelamento.md)
8. **Proposta congela no envio para aprovação.** A versão grava um snapshot de todos os insumos e do resultado; recalcular do snapshot dá o mesmo número. — [ADR 0008](../../../technical-context/adr/0008-versionamento-e-congelamento.md)
9. **Ações críticas via MCP não executam direto.** Criam `PendingAction` e devolvem `requires_confirmation`. Escritas via MCP exigem `idempotencyKey`. — [ADR 0006](../../../technical-context/adr/0006-mcp-route-handler.md)
10. **Nada longo síncrono.** Funções SSR do Amplify têm limite de tempo: deck, importação grande, exportação pesada viram job com `jobId`. — [ADR 0007](../../../technical-context/adr/0007-aws-amplify-hosting.md)

### Convenções obrigatórias

- TypeScript `strict`, sem `any`. Branded types para `Cents`, `Bp` e IDs (`PersonId`, `ProposalId`…).
- Validação com **Zod** em toda borda (Server Action, Route Handler, ferramenta MCP, linha de planilha); tipos inferidos dos schemas.
- `import 'server-only'` em tudo dentro de `src/server`.
- Código em **inglês**; textos de UI em **pt-BR** ([framework de mensagens](../../../technical-context/../business-context/MESSAGING_FRAMEWORK.md)).
- Fronteiras entre camadas verificadas por lint (`no-restricted-imports` ou `eslint-plugin-boundaries`).
- Nunca usar dados reais de salário em dev, preview ou staging.

### Checklist de conformidade (por PR)

- [ ] Nenhum `number` float para dinheiro; nenhum delete em coleção financeira
- [ ] Fórmula nova/alterada está em `src/domain/` com teste unitário (+ caso de referência se afeta preço)
- [ ] Serviço novo recebe `actor`, checa permissão e grava auditoria na transação
- [ ] Teste de permissão para todos os perfis, incluindo "não retorna salário" (tela e MCP)
- [ ] UI/MCP não importam models nem repositórios
- [ ] Ação crítica via MCP passa por `PendingAction`
- [ ] Nada síncrono que possa estourar o limite do Amplify
- [ ] ADR criado/atualizado se houve decisão de arquitetura

## Dependências Externas
- **Google Cloud OAuth client** (tipo Web) no projeto Google da Squadfy, com redirect `http://localhost:3000/api/auth/callback/google` → `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
- **MongoDB em replica set**: local via Docker (`mongo:7 --replSet rs0`) ou cluster Atlas de dev → `MONGODB_URI`.
- Variáveis: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ALLOWED_GOOGLE_DOMAIN`, `BOOTSTRAP_ADMIN_EMAIL` (seed).
- Linear: **não configurado** neste projeto — rastreamento manual (limitação registrada).
