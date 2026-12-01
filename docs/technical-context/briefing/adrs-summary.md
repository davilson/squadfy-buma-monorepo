# Resumo das ADRs · BU Manager

> Gerado por `/docs-commands:discover` em 2026-11-30 a partir de [docs/technical-context/adr/](../adr/). Atualizado por `/engineer:discover` em 2026-12-01.
> 10 ADRs, todas **Aceitas** (0 malformadas):
> - 2 emendas: ADR-005 (sem 2FA, 30/11) e ADR-008 (grades por revisão, 01/12);
> - 1 pendência resolvida no código: o arredondamento da ADR-003.

## Índice

| ADR | Título | Categoria | Impacto |
|---|---|---|---|
| [ADR-001](../adr/0001-nextjs-full-stack-app-unico.md) | Next.js full-stack em app único | code-organization | Alto |
| [ADR-002](../adr/0002-mongodb-atlas-mongoose.md) | MongoDB Atlas + Mongoose com transações | database | Alto |
| [ADR-003](../adr/0003-dinheiro-em-centavos-inteiros.md) | Dinheiro em centavos inteiros, percentuais em basis points | domain / financial | Alto |
| [ADR-004](../adr/0004-dominio-puro-e-camada-de-servicos.md) | Domínio puro + camada de serviços única para tela e MCP | code-organization | Alto |
| [ADR-005](../adr/0005-better-auth-sso-2fa-oauth.md) | Better Auth: Google SSO, OAuth 2.1 para MCP (emendada: sem 2FA) | security / auth | Alto |
| [ADR-006](../adr/0006-mcp-route-handler.md) | Servidor MCP como Route Handler no Next | api / agents | Alto |
| [ADR-007](../adr/0007-aws-amplify-hosting.md) | AWS Amplify Hosting com deploy por branch | infra | Médio |
| [ADR-008](../adr/0008-versionamento-e-congelamento.md) | Versionamento por vigência e congelamento de propostas (emendada: grades anuais por revisão) | domain / data | Alto |
| [ADR-009](../adr/0009-permissoes-no-servidor-e-auditoria.md) | Permissões no servidor + auditoria de toda escrita | security | Alto |
| [ADR-010](../adr/0010-precificacao-markup-por-componente.md) | Precificação por markup sobre custo, por componente | domain / business | Alto |

---

## Code organization

### ADR-001 · Next.js full-stack em app único — Alto
**Decisão:** um app Next.js (App Router, TypeScript) concentra UI, Server Actions, Route Handlers (auth, MCP, jobs, export) e domínio. Sem monorepo de pacotes; separação por pastas `src/domain`, `src/server`, `src/app`.
**Obrigatório:** disciplina de camadas via lint. `src/domain` deve permanecer extraível (puro).
**Atenção:** acoplamento ao runtime Next e aos limites do Amplify.

### ADR-004 · Domínio puro + camada de serviços — Alto
**Decisão:** três camadas em sentido único: `src/app` e `src/server/mcp` → `src/server/services` → (`authz`, `audit`, `repositories`, `src/domain`).
**Obrigatório:**
- `src/domain` sem I/O, sem Next, sem Mongoose.
- Serviços recebem `Actor` (usuário + origem `screen|agent` + cliente MCP), checam permissão, abrem transação, gravam auditoria e devolvem DTO filtrado.
- UI e MCP **nunca** acessam repositórios ou models.

## Database

### ADR-002 · MongoDB Atlas + Mongoose — Alto
**Decisão:** Atlas em replica set com transações multi-documento; Mongoose para schemas/índices; Zod nas fronteiras.
**Modelagem:** embutir o que nasce e morre junto (componentes e itens na versão da proposta); referenciar entidades com ciclo de vida próprio (pessoa, cliente, BU, projeto, parcela, alocação).
**Obrigatório:** toda operação multi-coleção em `session.withTransaction()`. Replica set também em dev/teste (`mongodb-memory-server` replSet).
**Atenção:** sem integridade referencial no banco — serviços validam referências; agregações de dashboard exigem índices planejados.

## Domain / financial

### ADR-003 · Centavos inteiros e basis points — Alto
**Decisão:** R$ persistidos como inteiro em centavos (`Number.isSafeInteger`); percentuais em bp. Cálculo com `decimal.js` em `src/domain/money`; arredondar só no resultado final. Branded types `Cents`/`BasisPoints`. Formatação só na UI.
**Obrigatório:** nunca float; conversão explícita na entrada (`parseBRL` → `Cents`).
**Resolvido no código (epic-002):** `ROUND_HALF_UP`, igual ao `ROUND` do Google Sheets (`src/domain/money/decimal.ts`). O caso de referência é o custo do prestador, R$ 11.600,00/mês e R$ 72,50/h. Ainda falta conferir contra a planilha de precificação quando o motor de propostas existir.

### ADR-008 · Vigências e congelamento — Alto
**Decisão:** custo da pessoa, tabela de referência, alíquota e metas têm `validFrom/validTo`; alterar = nova vigência. Proposta → versões (imutáveis após envio) → cenários. Envio para aprovação grava snapshot completo dos insumos e do resultado. Rascunho recalcula com custos vigentes.
**Obrigatório:** nada financeiro é apagado (`archivedAt`, estorno, reversão). Índice `(entityId, validFrom)` para consultas "vigente em data X".
**Emenda 01/12/2026 (epic-002):** cadastros mensais usam **revisão por (entidade, ano fiscal)** em vez de `validFrom/validTo`. Isso vale para tabela de referência, preço de item, plano do prestador e metas.
- A implementação é o plugin `yearPlanPlugin`: revisão `n+1` imutável, a anterior com `isCurrent:false` + `supersededAt`.
- Índice parcial único `isCurrent:true` por (entidade, ano).
- Revisão desatualizada gera `conflict`.
- Ano N+1 nasce copiado de N, sem sobrescrever.

### ADR-010 · Markup por componente — Alto
**Decisão:** versão/cenário = lista de componentes (`squad`, `infra`, `licenses`, `vendors`, `media_other`), cada um com `markupBp`, desconto e `taxRateBp`. Imposto por gross-up: `contrato = semImposto ÷ (1 − alíquota)`. Margem vs. meta = margem sobre valor sem imposto; DTO traz as três leituras. Tabela por cargo vira só referência/alerta.
**Pendente:** D4 (desconto antes do gross-up), D5 (alíquota versionada), D6 (markup padrão e piso) — domínio parametrizado para absorver sem migração.

## Security / auth

### ADR-005 · Better Auth — Alto
**Decisão:** Better Auth embutido (`/api/auth/[...all]`): Google restrito ao domínio Workspace + convite; **sem 2FA no app** (emenda 30/11/2026, risco LGPD aceito); plugin OAuth provider/MCP (registro dinâmico, PKCE); adapter MongoDB.
**Obrigatório:** perfil e BUs em coleção do domínio, **não** nos claims; carregados a cada requisição (revogação imediata). Fixar versão; testes E2E de login e OAuth.

### ADR-009 · Permissões no servidor + auditoria — Alto
**Decisão:** `can(actor, action, resource)` declarativo, escopado por BU; filtragem por campo no DTO (`serializePerson`); pessoa compartilhada → só custo rateado da BU do actor. `audit_events` append-only na mesma transação da escrita; leituras sensíveis também auditadas.
**Obrigatório:** dado sensível não sai do servidor. Salário/encargos criptografados em repouso.
**Pendente (ADR-011):** mecanismo de criptografia (Queryable Encryption/CSFLE vs. aplicação + KMS).
**Enquanto pendente:** só dados fictícios de contrato, em qualquer ambiente. Contrato e custo ficam fora do DTO sem `person.salary.view` (`serializeProvider`) e mascarados no log e na auditoria.

## API / agents

### ADR-006 · MCP como Route Handler — Alto
**Decisão:** `POST /api/mcp` com `@modelcontextprotocol/sdk`, Streamable HTTP sem estado; `/.well-known/oauth-protected-resource` aponta para Better Auth. Ferramentas são adaptadores finos (Zod → `Actor{origin:'agent'}` → serviço).
**Obrigatório:** ações críticas (`approve_proposal`, `reject_proposal`, `set_proposal_status`→won, `publish_price_table`, `upsert_person` com salário) criam `PendingAction`. Escritas exigem `idempotencyKey`; rate limit por usuário. Tarefas longas devolvem `jobId`.
**Pendente:** mecanismo de confirmação (tela vs. `confirm_action` com token de uso único).

## Infra

### ADR-007 · AWS Amplify Hosting — Médio
**Decisão:** Amplify SSR ligado ao GitHub. `main` → produção, `staging` → homologação, previews por PR com banco de preview. Segredos no Amplify/Secrets Manager. Atlas na mesma região (`sa-east-1`). Logs no CloudWatch.
**Atenção:** limite de tempo SSR (tarefas longas assíncronas); sem IP de saída fixo (allowlist Atlas); cron via EventBridge Scheduler → rota protegida.

---

## Decisões pendentes (virarão ADR)

1. Integração Google Slides/Drive (OAuth do usuário vs. service account)
2. Processamento assíncrono no Amplify
3. **ADR-011:** criptografia de salário (Queryable Encryption/CSFLE vs. aplicação). **Bloqueia valores reais de contrato.**
4. Alíquota de imposto versionada (reforma tributária)

Ver também [ARCHITECTURE_CHALLENGES.md](../ARCHITECTURE_CHALLENGES.md).
