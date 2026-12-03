# Especificação de API

O sistema não expõe API REST pública. Há três superfícies, e todas passam pela camada de serviços ([ADR 0004](adr/0004-dominio-puro-e-camada-de-servicos.md)):

1. **Server Actions / Server Components**: usadas pela UI.
2. **Route Handlers** em `/api/*`: auth, MCP, jobs, exportações.
3. **Ferramentas MCP**: usadas por agentes.

## Autenticação

| Superfície | Mecanismo |
|---|---|
| UI | Sessão Better Auth (cookie httpOnly), login Google Workspace (sem 2FA) |
| MCP | Bearer token OAuth 2.1 emitido pelo Better Auth (PKCE, registro dinâmico de cliente); metadados em `/.well-known/oauth-protected-resource` |
| Jobs | Segredo compartilhado com EventBridge (header assinado) + allowlist |

Em todas, o servidor resolve um `Actor { userId, role, buIds, origin, mcpClient? }` carregando o perfil do banco a cada requisição.

## Route Handlers

| Rota | Método | Descrição |
|---|---|---|
| `/api/auth/[...all]` | * | Better Auth (login, sessões, OAuth provider) |
| `/api/mcp` | POST | Servidor MCP (Streamable HTTP, sem estado) |
| `/api/jobs/[name]` | POST | Gatilhos agendados (`mark-overdue-installments`, `proposal-expiry`) |
| `/api/export/[kind]` | GET | Exportações (dashboard, parcelas, proposta, auditoria) com permissão + auditoria |

## Server Actions (por módulo)

| Módulo | Ações |
|---|---|
| Cadastros | `upsertBusinessUnit`, `setBuGoal`, `upsertPerson`, `addPersonCostTerm`, `upsertRole`, `draftPriceTable`, `publishPriceTable`, `upsertTool`, `upsertClient` |
| Alocação | `setAllocation`, `registerOverallocationException` |
| Cadastros › Precificação | `savePricingDefaults`, `copyPricingDefaultsYear`, `loadPricingDefaultsHistory` (`cadastros/precificacao/actions.ts`; escrita com `pricing.edit`) |
| Propostas | `createProposal`, `loadRenewalCandidates` (`propostas/actions.ts`) |
| Proposta (detalhe) | `updateProposalHeader`, `saveDecreaseReason`, `archiveProposal`, `submitProposal`, `approveProposal`, `rejectProposal`, `reviseProposal`, `markProposalSent`, `markProposalNegotiating`, `markProposalWon`, `markProposalLost` (`propostas/(detalhe)/[id]/actions.ts`) |
| Proposta › Precificação | `saveScenario`, `simulateScenario`, `addScenario` (vazio ou duplicado via `fromScenarioId`), `renameScenario`, `setPrimaryScenario`, `archiveScenario` (`propostas/(detalhe)/[id]/precificacao/actions.ts`) |
| Projetos | `startProject`, `registerAmendment`, `registerInvoice`, `registerPayment`, `uploadActuals`, `confirmActualsImport`, `undoActualsImport` |
| Agentes | `confirmPendingAction`, `rejectPendingAction`, `revokeMcpSession` |
| Usuários | `inviteUser`, `updateUserRole` |

As ações de proposta chamam `proposalsService`, `proposalScenariosService` e `proposalWorkflowService`; as de padrões chamam `pricingDefaultsService`. Escritas de proposta usam controle otimista: `expectedVersion` no cabeçalho e nas transições, `expectedRev` nos cenários. O deck (`generateDeck`) fica para um épico próprio (D11).

## Ferramentas MCP

Entradas validadas por Zod; saídas incluem contexto (`marginBase: 'net_of_tax'`, `priceTableVersion`, `costFrozenAt`, `actualsImportedAt`). Valores monetários retornam em centavos **e** formatados (`"R$ 468.000,00"`).

| Ferramenta | Tipo | Crítica | Fase |
|---|---|---|---|
| `get_bu_health` | L | | 5a |
| `get_pipeline` | L | | 5a |
| `get_receivables` | L | | 5a |
| `get_capacity` | L | | 5a |
| `find_available_people` | L | | 5a |
| `list_proposals` / `get_proposal` | L | | 5a |
| `simulate_proposal` | L | | 5a |
| `list_projects` / `get_project` | L | | 5a |
| `get_price_table`, `list_people`, `list_tools`, `list_clients` | L | | 5a |
| `set_allocation` | E | | 5b |
| `create_proposal` / `update_proposal` | E | | 5b |
| `submit_for_approval` | E | | 5b |
| `approve_proposal` / `reject_proposal` | E | ✅ | 5b |
| `set_proposal_status` | E | ✅ (ganha) | 5b |
| `generate_proposal_deck` | E (job) | | 5b |
| `register_invoice` / `register_payment` | E | | 5b |
| `import_actuals` | E (job) | | 5b |
| `upsert_person` | E | ✅ (salário) | 5b |
| `upsert_tool`, `set_bu_goal` | E | | 5b |
| `publish_price_table` | E | ✅ | 5b |
| `get_job_status` | L | | 5b |

**Ação crítica:** a resposta traz `{ status: 'requires_confirmation', pendingActionId, impactSummary }`. A execução acontece depois da confirmação na tela "Aguardando sua confirmação" (mecanismo de confirmação no próprio chat: **TO BE COMPLETED**).

**Escrita:** `idempotencyKey` obrigatório; repetição com a mesma chave devolve o resultado original.

**Rate limit:** por usuário (valores TO BE COMPLETED); resposta `rate_limited` com `retryAfter`.

## Erros

| Código | Significado |
|---|---|
| `unauthenticated` | Sessão/token ausente ou inválido |
| `forbidden` | Perfil sem permissão (não revela se o recurso existe em outra BU) |
| `validation_error` | Zod; inclui caminho do campo |
| `invalid_transition` | Transição de status não permitida |
| `comment_required` | Aprovação abaixo da meta ou sem meta, reprovação ou perda com motivo "outro" sem comentário |
| `submission_blocked` | Envio com bloqueios (sem custo, `cost_not_available`, cliente inativo, probabilidade/validade ausentes, motivo de renovação com Δ < 0) |
| `cost_not_available` | Item do Squad sem custo em nenhum ano ou sem prestador ativo do cargo na BU |
| `discount_exceeds_value` / `invalid_tax_rate` | Desconto maior que o valor antes do desconto; alíquota fora de [0, 100%) |
| `scenario_limit` / `primary_scenario_required` | Mais de 4 cenários ativos; operação que deixaria a versão sem principal |
| `version_frozen` | Escrita em versão já congelada |
| `overallocation` | Alocação > 100% sem exceção |
| `conflict` | Versão desatualizada (controle otimista por `version`) |
| `requires_confirmation` | Ação crítica via agente |
| `rate_limited` | Limite excedido |
