# Regras Críticas · BU Manager

> Gerado por `/docs-commands:discover` em 2026-11-30 e atualizado por `/engineer:discover` em 2026-12-01. Fontes: [CLAUDE.meta.md](../CLAUDE.meta.md), [index.md](../index.md) e [ADRs](../adr/).
> Valem para todo o código: épicos 001 e 002 já entregues. Este arquivo é copiado integralmente para todo `context.md`.

## Regras não-negociáveis

1. **Dinheiro nunca em float.** Valores em centavos inteiros (`Cents`), percentuais em basis points (`Bp`, 1% = 100). Cálculo com `decimal.js` em `src/domain/money`; arredondar só no resultado final. Nunca `toFixed` para lógica. Formatação BRL só na borda da UI. — [ADR 0003](../adr/0003-dinheiro-em-centavos-inteiros.md)
2. **Regra de cálculo só em `src/domain/`.** Funções puras: sem I/O, sem Next, sem Mongoose. Toda fórmula tem teste unitário e, se afeta preço, caso de referência da planilha em `tests/fixtures/reference`. — [ADR 0004](../adr/0004-dominio-puro-e-camada-de-servicos.md)
3. **Tudo passa pela camada de serviços.** Server Components, Server Actions e ferramentas MCP chamam `src/server/services`. Nunca importar models/repositórios em `src/app` ou `src/server/mcp`. Tela e agente usam o mesmo serviço. — [ADR 0004](../adr/0004-dominio-puro-e-camada-de-servicos.md)
4. **Permissão no servidor; salário nunca vaza.** Todo serviço recebe `actor` e chama `assertCan(actor, action, resource)`. DTOs de pessoa e prestador passam por serializadores que omitem os campos sem `person.salary.view` (`serializePerson`, `serializeProvider`). Até a ADR-011, só dados fictícios de contrato. Salário não sai do servidor sem permissão: nem em props de Client Component, nem em logs, nem em mensagens de erro, nem via MCP. — [ADR 0009](../adr/0009-permissoes-no-servidor-e-auditoria.md)
5. **Toda escrita é auditada na mesma transação.** `audit_events` é append-only, com `origin: 'screen'|'agent'` e `before/after` (salário mascarado ou criptografado). — [ADR 0009](../adr/0009-permissoes-no-servidor-e-auditoria.md)
6. **Operações multi-coleção usam transação.** `session.withTransaction()`, passando a `session` a todos os repositórios (ex.: proposta ganha → projeto + alocações + parcelas + auditoria). — [ADR 0002](../adr/0002-mongodb-atlas-mongoose.md)
7. **Nada financeiro é editado nem apagado.** Vigências, versões enviadas, parcelas faturadas e lotes importados são imutáveis. Mudança cria nova vigência, nova revisão (grades anuais: `yearPlanPlugin`), nova versão ou reversão registrada. `archivedAt` em vez de delete; sem `deleteOne/deleteMany` em coleções financeiras. — [ADR 0008](../adr/0008-versionamento-e-congelamento.md)
8. **Proposta congela no envio para aprovação.** A versão grava um snapshot de todos os insumos e do resultado; recalcular do snapshot dá o mesmo número. — [ADR 0008](../adr/0008-versionamento-e-congelamento.md)
9. **Ações críticas via MCP não executam direto.** Criam `PendingAction` e devolvem `requires_confirmation`. Escritas via MCP exigem `idempotencyKey`. — [ADR 0006](../adr/0006-mcp-route-handler.md)
10. **Nada longo síncrono.** Funções SSR do Amplify têm limite de tempo: deck, importação grande, exportação pesada viram job com `jobId`. — [ADR 0007](../adr/0007-aws-amplify-hosting.md)

## Convenções obrigatórias

- TypeScript `strict`, sem `any`. Branded types para `Cents`, `Bp` e IDs (`PersonId`, `ProposalId`…).
- Validação com **Zod** em toda borda (Server Action, Route Handler, ferramenta MCP, linha de planilha); tipos inferidos dos schemas.
- `import 'server-only'` em tudo dentro de `src/server`.
- Código em **inglês**; textos de UI em **pt-BR** ([framework de mensagens](../../business-context/MESSAGING_FRAMEWORK.md)).
- Fronteiras entre camadas verificadas por lint (`eslint-plugin-boundaries` + `no-restricted-imports`); `pnpm lint` falha se violadas.
- Nunca usar dados reais de salário em dev, preview ou staging.

## Checklist de conformidade (por PR)

- [ ] Nenhum `number` float para dinheiro; nenhum delete em coleção financeira
- [ ] Fórmula nova/alterada está em `src/domain/` com teste unitário (+ caso de referência se afeta preço)
- [ ] Serviço novo recebe `actor`, checa permissão e grava auditoria na transação
- [ ] Teste de permissão para todos os perfis, incluindo "não retorna salário" (tela e MCP)
- [ ] UI/MCP não importam models nem repositórios
- [ ] Ação crítica via MCP passa por `PendingAction`
- [ ] Nada síncrono que possa estourar o limite do Amplify
- [ ] ADR criado/atualizado se houve decisão de arquitetura
