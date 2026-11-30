# Guia de desenvolvimento para IA

Leia antes de escrever código neste repositório. Complementa [BUSINESS_LOGIC.md](BUSINESS_LOGIC.md) e [CODEBASE_GUIDE.md](CODEBASE_GUIDE.md).

## Regras inegociáveis

1. **Dinheiro:** nunca `number` em float. Use `Cents` (inteiro) e `Bp` (basis points) de `src/domain/money`; calcule com `decimal.js`; arredonde só no fim. Nunca `toFixed` para lógica.
2. **Domínio puro:** fórmula nova ou alterada → `src/domain/**`, sem I/O, com teste unitário e, se afetar preço, caso de referência em `tests/fixtures/reference`.
3. **Sempre pela camada de serviços:** Server Components, Server Actions e ferramentas MCP chamam `src/server/services`. Nunca importar models do Mongoose em `src/app` ou `src/server/mcp`.
4. **Permissão no servidor:** todo serviço recebe `actor` e chama `authz.assert(...)`. DTOs de pessoa passam por `serializePerson(actor, …)`. **Salário nunca vai para o client** sem permissão, nem em props de Client Component, nem em logs, nem em mensagens de erro.
5. **Auditoria:** toda escrita grava `audit_events` **na mesma transação**.
6. **Transações:** operações que tocam mais de uma coleção usam `session.withTransaction`; passe a `session` para todos os repositórios.
7. **Imutabilidade:** não editar vigências, versões enviadas, parcelas faturadas nem lotes importados. Crie nova vigência, nova versão ou reversão. Não usar `deleteOne/deleteMany` em coleções financeiras.
8. **Ações críticas via MCP** criam `PendingAction`; nunca executar direto.
9. **Escritas via MCP** exigem `idempotencyKey`.

## Convenções de código

- TypeScript `strict`, sem `any`. Branded types para `Cents`, `Bp`, IDs (`PersonId`, `ProposalId`…).
- Validação de entrada com **Zod** na borda (Server Action, Route Handler, ferramenta MCP, linha de planilha). Tipos inferidos dos schemas.
- Nomes de código em **inglês**; textos de UI em **português** (ver [framework de mensagens](../business-context/MESSAGING_FRAMEWORK.md)). Enums de status em inglês (`draft`, `in_approval`, …) com rótulos pt-BR na UI.
- Arquivos `kebab-case.ts`; componentes React `PascalCase`.
- `import 'server-only'` em tudo dentro de `src/server`.
- Server Components por padrão; `'use client'` só para interatividade (tabelas editáveis, gráficos, formulários).
- Erros de domínio tipados (`DomainError` com `code`), mapeados para mensagens pt-BR na UI e para erros MCP com `code`.
- Datas: armazenar UTC; competência como `YYYY-MM`; exibir em `America/Sao_Paulo`, formato `dd/mm/aaaa`.

## Padrões

```ts
// Serviço (esqueleto)
export async function submitForApproval(actor: Actor, input: SubmitInput) {
  const data = SubmitInput.parse(input);
  return withTransaction(async (session) => {
    const proposal = await proposalsRepo.get(data.proposalId, { session });
    authz.assert(actor, 'proposal.submit', proposal);
    const snapshot = await buildSnapshot(proposal, { session });     // custos vigentes
    const next = proposalDomain.submit(proposal, snapshot);          // puro: valida e congela
    await proposalsRepo.save(next, { session });
    await audit.record(actor, 'proposal.submit', proposal, next, { session });
    return toProposalDTO(actor, next);
  });
}
```

```ts
// Ferramenta MCP (adaptador fino)
server.tool('simulate_proposal', SimulateInput.shape, async (args, ctx) => {
  const actor = actorFromMcp(ctx);
  const result = await services.proposals.simulate(actor, args);
  return toMcpResult(result); // inclui base da margem, versões usadas, distância da meta em pp
});
```

## Testes esperados por tipo de mudança

| Mudança | Testes |
|---|---|
| Fórmula/regra de domínio | Unitário (Vitest) + caso de referência |
| Serviço novo/alterado | Integração (Mongo replSet em memória) + auditoria gravada |
| Endpoint, Server Action ou ferramenta MCP | Teste de permissão para cada perfil (inclui "não vaza salário") |
| Fluxo de tela crítico | E2E Playwright |

## Armadilhas

- `Number(0.1 + 0.2)` e somas de float: use `decimal.js`.
- Markup ≠ margem: 50% de markup = 33,33% de margem.
- Gross-up do imposto: `contrato = semImposto / (1 − t)`, não `semImposto × (1 + t)`.
- Conexão Mongoose em serverless: reutilizar a conexão em cache global; não abrir uma por requisição.
- Transações MongoDB exigem replica set também nos testes.
- Server Actions são endpoints públicos: valide e autorize sempre, mesmo vindo da sua tela.
- Não passe objetos Mongoose para Client Components; serialize DTOs.
- Funções SSR do Amplify têm limite de tempo: nada longo de forma síncrona (deck, importações grandes, exportações pesadas).
- `revalidatePath`/`revalidateTag` depois de escritas, senão o dashboard mostra dado antigo.

## Segurança

- Não logar payloads com salário. Logger com redaction de `salary*`, `benefits*`, `costTerms`.
- Segredos só em variáveis de ambiente do Amplify / Secrets Manager.
- Exportações com dado sensível respeitam o perfil e ficam auditadas.
