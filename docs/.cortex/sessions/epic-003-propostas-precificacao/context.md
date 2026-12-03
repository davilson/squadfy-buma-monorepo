# Context: Propostas e precificação (epic-003)

> Strategy · 01/12/2026 · Perfil: Tech Lead · Fase 2 do roadmap
> Fontes: [features/propostas-precificacao.md](../../../business-context/features/propostas-precificacao.md), [SALES_PROCESS.md](../../../business-context/SALES_PROCESS.md), [BUSINESS_LOGIC §2–3](../../../technical-context/BUSINESS_LOGIC.md), ADR 0008 e 0010, [brainstorm](../../../business-context/brainstorm/epic-003-propostas-precificacao-2026-12-01.md).

## Objetivo
O diretor da BU monta no sistema uma proposta por componentes (Squad, Infra/cloud, Licenças, Fornecedores, Mídia/outros), vê custo, valor sem imposto, valor do contrato e as três leituras de margem, compara cenários e conduz a proposta pelo funil (rascunho → em aprovação → aprovada → enviada → em negociação → ganha | perdida) com congelamento no envio. A proposta MyBar 2027, montada com os insumos da planilha, chega ao **mesmo valor de contrato da planilha, centavo a centavo**.

## Escopo
**Incluído:**
1. **Domínio de precificação** (`src/domain/pricing`), por componente:
   - Custo do Squad por item e mês.
   - Custos diretos, mensais ou únicos.
   - Cascata custo → markup → desconto → imposto → contrato.
   - Três leituras de margem.
   - Política de arredondamento isolada e caso de referência MyBar 2027.
2. **Padrões de precificação por ano fiscal** (D5/D6):
   - Alíquota padrão (20%) e markup padrão por tipo de componente.
   - Grade anual com revisão (plugin `year-plan`), editada por quem tem `pricing.edit`.
   - Nova aba "Precificação" em Cadastros, com cópia do ano N para N+1.
3. **Proposta (cabeçalho):**
   - BU e cliente.
   - Título e modelo de contrato: `monthly_allocation`, `fixed_scope` ou `hour_bank`.
   - Mês de início e duração em meses.
   - Probabilidade de ganho e validade.
   - Links (documentação e proposta comercial).
   - Renovação: vínculo a uma proposta ganha da mesma BU e cliente, ou nome + valor manual do contrato anterior.
   - Arquivar rascunho (`archivedAt`).
4. **Versões e cenários:**
   - A proposta tem versões numeradas; cada versão tem 1 a 4 cenários e um cenário **principal**.
   - Criar cenário vazio ou duplicado de outro; renomear; definir o principal; arquivar um cenário que não é o principal.
   - Uma versão em rascunho é viva: recalcula com os custos vigentes.
5. **Montagem do cenário:**
   - Componentes com markup, desconto (em % ou R$) e alíquota próprios. Valores iniciais vêm dos padrões do ano fiscal do mês de início.
   - Itens do Squad: prestador nomeado da BU da proposta, perfil genérico (cargo + nível, custo médio) ou vaga a contratar (cargo + nível, custo médio, marcada "contratar"). Cada item tem % de dedicação, mês de início relativo e número de meses.
   - Linhas de custo direto em qualquer componente: descrição, valor, recorrência `monthly` | `one_time`.
6. **Cálculo e leitura:**
   - Cascata por componente e total.
   - Margem sobre o valor sem imposto (comparada à meta da BU), margem sobre o contrato e markup efetivo.
   - Distância da meta em pp.
   - FTE do cenário (Σ dedicação × meses ÷ duração).
   - Alertas:
     - margem abaixo da meta;
     - BU sem meta no ano;
     - custo de ano não cadastrado (fallback);
     - item do Squad abaixo do preço de referência do cargo;
     - validade vencendo em até 7 dias ou vencida;
     - renovação com valor menor.
7. **Comparação de cenários** lado a lado na versão atual: custo, valor sem imposto, contrato, lucro bruto, margens, distância da meta e FTE.
8. **Funil e aprovação:**
   - Enviar para aprovação, com congelamento: snapshot completo de insumos e resultado da versão.
   - Aprovar: só o diretor da BU dona da proposta; comentário obrigatório se a margem estiver abaixo da meta.
   - Reprovar: comentário obrigatório.
   - Marcar enviada e marcar em negociação.
   - Revisar: cria a versão N+1 a partir de uma aprovada, enviada ou em negociação.
   - Marcar ganha ou perdida. Perdida exige motivo e comentário opcional.
   - Histórico de versões e de decisões na tela.
9. **Permissões:**
   - Nova ação `proposal.view`.
   - Uso de `proposal.edit`, `proposal.approve` e `proposal.set_outcome`, já existentes na matriz.
   - Serializador da versão que omite o custo individual de prestadores nomeados para quem não tem `person.salary.view` na BU.
10. **Telas:**
    - `/propostas`: lista e kanban por status, filtros por status e cliente, com alerta de validade.
    - `/propostas/nova`.
    - `/propostas/[id]`: detalhe, versões, decisões e ações do funil.
    - `/propostas/[id]/precificacao`: editor do cenário com a cascata.
    - `/propostas/[id]/cenarios`: comparação.
    - `/cadastros/precificacao`: padrões de precificação.
    - Item "Propostas" na sidebar.
11. **Seed** com proposta fictícia (inclui uma versão do caso MyBar com dados fictícios de pessoas).
12. **Testes:**
    - Unitários de domínio e caso de referência MyBar 2027.
    - Invariante "recalcular do snapshot dá o mesmo número".
    - Integração por serviço, incluindo transações do funil.
    - Permissão (perfil × ação e "não retorna custo de pessoa").
    - E2E do fluxo rascunho → aprovada → ganha.
13. **Docs:**
    - BUSINESS_LOGIC §2–3 (D4, D5, D6, cenários, renovação).
    - Emendas na ADR-0010 (D4–D6) e na ADR-0008 (versão × cenário, reprovação, revisão).
    - PRODUCT_STRATEGY (D4, D5, D6 resolvidas).
    - features/propostas-precificacao.md, API_SPECIFICATION e CODEBASE_GUIDE (coleções).

**Excluído:**
- **Ganha → projeto + alocações reservadas + cronograma de parcelas** → Fase 3. Aqui "ganha" grava só o status, a data e a versão final.
- **Disponibilidade da pessoa e conflitos de alocação na montagem** → épico de alocação e capacidade.
- **Deck no Google Slides** (D11 em aberto) → épico próprio. Aqui só o campo de link da proposta comercial.
- Templates de squad, exportação da proposta em planilha e importação da planilha atual.
- Ferramentas MCP de propostas, `PendingAction` e `idempotencyKey` → Fase 5. Os serviços já recebem `actor.origin`.
- Job de vencimento (`proposal-expiry`) e notificações. O alerta de validade é calculado na leitura.
- Regime tributário, CBS/IBS e alíquotas por cliente (D5 decidiu padrão editável).
- Piso de markup bloqueante (D6 decidiu sem piso).
- Pessoa compartilhada entre BUs (D9): itens nomeados só da BU da proposta.
- Perfis Gestor (`assigned`) e Leitura: a matriz recebe `proposal.view`, mas os perfis continuam não atribuíveis.
- **Criptografia de contrato (ADR-011):** continua proibido gravar valores reais de contrato de pessoas. A planilha MyBar entra nos testes só com os **custos agregados** (custo do Squad e dos Servidores), nunca com salário individual.

## Regras de Negócio
1. Dinheiro em `Cents` e percentuais em `Bp`; cálculo em `Decimal`; arredondar só no resultado exibido/gravado. — ADR 0003; regra crítica 1
2. **Componentes:** `squad`, `infra`, `licenses`, `vendors` e `media_other`, no máximo 1 de cada tipo por cenário. Cada um tem `markupBp`, desconto (`{ kind: 'bp' | 'cents', value }`) e `taxRateBp` próprios. — ADR 0010; SALES_PROCESS
3. **Custo de um item do Squad** = Σ, nos meses cobertos pelo item, de `custoMensal(pessoa ou perfil, ano fiscal do mês) × dedicaçãoBp ÷ 10.000`.
   - Prestador nomeado: custo mensal diluído do ano.
   - Perfil genérico ou vaga: custo médio mensal do cargo + nível no ano, calculado sobre os prestadores `active` **da BU da proposta**. O valor não depende de quem abre a proposta (é o mesmo para todos e reprodutível no snapshot) e nunca expõe custo de outra BU. Sem nenhum prestador ativo do cargo na BU → `cost_not_available`. (Decisão de 03/12/2026: a média global vazava, por subtração, o custo de pessoas de outras BUs.)
   - — BUSINESS_LOGIC §1–2; decisão "custo/ano" 01/12/2026
4. **Ano sem custo cadastrado:** o mês usa o custo do **último ano fiscal anterior com custo** e a proposta mostra o alerta "custo de AAAA não cadastrado; usando AAAA−n".
   - Sem nenhum ano com custo → erro `cost_not_available` no item. Uma proposta com esse erro não pode ser enviada.
   - — decisão 01/12/2026
5. **Custo direto:** `monthly` = valor × meses da proposta; `one_time` = valor. — features/propostas-precificacao.md
6. **Cascata por componente (D4: desconto antes do gross-up):**
   - `custo = Σ itens + Σ custos diretos`
   - `semImpostoBruto = custo × (1 + markupBp/10.000)`
   - `desconto = semImpostoBruto × descontoBp/10.000` (ou o valor em R$)
   - `semImposto = semImpostoBruto − desconto`
   - `contrato = semImposto ÷ (1 − taxRateBp/10.000)`
   - `imposto = contrato − semImposto`
   - `lucroBruto = semImposto − custo`
   - Restrições: o desconto não pode ser maior que `semImpostoBruto`; `taxRateBp < 10.000`.
   - — BUSINESS_LOGIC §2; D4 resolvida 01/12/2026
7. **Totais e margens** sobre a soma dos componentes:
   - Margem s/ valor sem imposto = lucroBruto ÷ semImposto. É a leitura comparada à meta da BU do ano fiscal do mês de início.
   - Margem s/ contrato = lucroBruto ÷ contrato.
   - Markup efetivo = lucroBruto ÷ custo.
   - A leitura sempre informa a base e a distância da meta em pp.
   - — ADR 0010; BUSINESS_LOGIC §2
8. **Padrões (D5/D6):**
   - A alíquota padrão (inicial 20% = 2.000 bp) e o markup padrão por tipo de componente (inicial 50% = 5.000 bp para todos) vêm da grade de padrões do ano fiscal do mês de início.
   - O componente copia o padrão ao ser criado e passa a ser editável; mudar o padrão depois não altera propostas existentes.
   - Sem grade no ano → usa o último ano anterior, com alerta.
   - Não há piso de markup.
   - — D5 e D6 resolvidas 01/12/2026
9. **Arredondamento:**
   - Cálculo interno em `Decimal`, sem arredondar valores intermediários.
   - O ponto exato de arredondamento (por componente ou no total) é fixado pelo caso de referência MyBar 2027 a partir das células da planilha.
   - Até a planilha chegar, a política inicial é: cada valor exibido é arredondado do `Decimal` exato, e o total vem do exato, não da soma dos arredondados.
   - — ARCHITECTURE_CHALLENGES §3; decisão 01/12/2026
10. **Caso de referência MyBar 2027 (provisório até a planilha):**
    - Squad: custo 861.927,50, markup 50%, imposto 20%.
    - Servidores: custo 56.471,00, markup 50%, imposto 20%.
    - Resultado: sem imposto 1.377.597,75; margem s/ sem imposto 33,33%; margem s/ contrato 26,67%.
    - A tela da planilha mostra contrato R$ 1.721.996. Com os valores exatos das células, o teste precisa bater centavo a centavo.
    - — BUSINESS_LOGIC §2
11. **Alerta de sanidade (referência):**
    - Item do Squad com preço implícito mensal (`custoMensal × (1 + markup do Squad)`) **abaixo** do preço de referência do cargo + nível no mês, por mais de 20% (`REFERENCE_DEVIATION_BP = 2.000`) → alerta no item.
    - Não bloqueia.
    - Visível só com `person.salary.view`.
    - — BUSINESS_LOGIC §2 (limiar definido 01/12/2026)
12. **Versões e cenários:**
    - Versão 1 nasce com a proposta e um cenário "Completo" principal.
    - Uma versão tem de 1 a 4 cenários e exatamente 1 principal.
    - Rascunho é vivo; a versão enviada para aprovação é **imutável** com snapshot.
    - Editar depois do envio exige "Revisar", que cria a versão N+1 copiada da última e volta a proposta para `draft`.
    - — ADR 0008; decisão 01/12/2026
13. **Snapshot no envio:** grava, por cenário:
    - componentes, itens e custos diretos;
    - custo mensal resolvido de cada item em cada mês e a origem do valor (prestador + revisão do plano, ou cargo/nível + custo médio);
    - padrões e revisão usados, meta da BU e revisão;
    - revisão da tabela de referência;
    - data de referência e resultado calculado.
    - Recalcular a partir do snapshot dá exatamente o mesmo resultado.
    - — ADR 0008; regra crítica 8
14. **Máquina de estados:**
    ```
    draft → in_approval                (submit)
    in_approval → approved             (approve)
    in_approval → draft                (reject: versão fica congelada como reprovada; cria N+1)
    approved → sent                    (markSent)
    sent → negotiating                 (markNegotiating)
    approved|sent|negotiating → draft  (revise: cria N+1)
    sent|negotiating → won             (markWon)
    draft|in_approval|approved|sent|negotiating → lost   (markLost, motivo obrigatório)
    ```
    `won` e `lost` são finais. Só `draft` pode ser arquivada. — BUSINESS_LOGIC §3; SALES_PROCESS; decisão 01/12/2026
15. **Pré-condições do envio:**
    - Cenário principal com ao menos 1 componente com custo > 0.
    - Nenhum item com `cost_not_available`.
    - Cliente ativo.
    - Probabilidade e validade preenchidas.
    - Se for renovação com Δ < 0, motivo preenchido.
    - — SALES_PROCESS
16. **Aprovação:**
    - Quem aprova ou reprova precisa de `proposal.approve` na BU da proposta: só o diretor da BU. A Diretoria geral não aprova.
    - Se a margem s/ valor sem imposto do cenário principal estiver abaixo da meta, ou a BU não tiver meta no ano, o comentário é obrigatório.
    - A reprovação sempre exige comentário.
    - — SALES_PROCESS; permissoes-auditoria.md
17. **Perda:** o motivo é um de `price`, `scope`, `deadline`, `competition` ou `other`; com `other`, o comentário é obrigatório. — BUSINESS_LOGIC §3
18. **Renovação:**
    - `Δ = contrato do cenário principal − contrato anterior`. O contrato anterior vem do cenário aprovado da versão final da proposta ganha vinculada, ou do valor manual.
    - Se Δ < 0, o motivo é obrigatório antes do envio.
    - Exibe Δ em R$ e %.
    - — SALES_PROCESS
19. **Probabilidade e validade:**
    - Probabilidade em Bp, de 0 a 10.000.
    - Validade (`validUntil`) obrigatória para enviar.
    - Alerta a 7 dias e badge "vencida" depois da data. É só exibição, não muda o status.
    - — BUSINESS_LOGIC §3
20. **Privacidade:**
    - O custo mensal de prestador nomeado (por item ou no snapshot) só sai do servidor para quem tem `person.salary.view` na BU da proposta.
    - Custos agregados por componente e as margens são visíveis a quem vê a proposta.
    - Auditoria grava totais e decisões, nunca o snapshot por pessoa.
    - — ADR 0009; regra crítica 4
21. **Auditoria:** toda escrita (criar, editar cabeçalho, editar cenário, transições, padrões) grava `audit_events` na mesma transação, com `origin`. — ADR 0009; regra crítica 5
22. **Concorrência:** a edição de um cenário usa `expectedUpdatedAt` (ou revisão); edição desatualizada → `conflict` com quem salvou e quando, como nos cadastros. — padrão epic-002

## Regras Críticas do Projeto
> Copiado integralmente de `docs/technical-context/briefing/critical-rules.md` em 01/12/2026.

> Gerado por `/docs-commands:discover` em 2026-11-30 e atualizado por `/engineer:discover` em 2026-12-01. Fontes: [CLAUDE.meta.md](../../../technical-context/CLAUDE.meta.md), [index.md](../../../technical-context/index.md) e [ADRs](../../../technical-context/adr/).
> Valem para todo o código: épicos 001 e 002 já entregues. Este arquivo é copiado integralmente para todo `context.md`.

### Regras não-negociáveis

1. **Dinheiro nunca em float.** Valores em centavos inteiros (`Cents`), percentuais em basis points (`Bp`, 1% = 100). Cálculo com `decimal.js` em `src/domain/money`; arredondar só no resultado final. Nunca `toFixed` para lógica. Formatação BRL só na borda da UI. — [ADR 0003](../../../technical-context/adr/0003-dinheiro-em-centavos-inteiros.md)
2. **Regra de cálculo só em `src/domain/`.** Funções puras: sem I/O, sem Next, sem Mongoose. Toda fórmula tem teste unitário e, se afeta preço, caso de referência da planilha em `tests/fixtures/reference`. — [ADR 0004](../../../technical-context/adr/0004-dominio-puro-e-camada-de-servicos.md)
3. **Tudo passa pela camada de serviços.** Server Components, Server Actions e ferramentas MCP chamam `src/server/services`. Nunca importar models/repositórios em `src/app` ou `src/server/mcp`. Tela e agente usam o mesmo serviço. — [ADR 0004](../../../technical-context/adr/0004-dominio-puro-e-camada-de-servicos.md)
4. **Permissão no servidor; salário nunca vaza.** Todo serviço recebe `actor` e chama `assertCan(actor, action, resource)`. DTOs de pessoa e prestador passam por serializadores que omitem os campos sem `person.salary.view` (`serializePerson`, `serializeProvider`). Até a ADR-011, só dados fictícios de contrato. Salário não sai do servidor sem permissão: nem em props de Client Component, nem em logs, nem em mensagens de erro, nem via MCP. — [ADR 0009](../../../technical-context/adr/0009-permissoes-no-servidor-e-auditoria.md)
5. **Toda escrita é auditada na mesma transação.** `audit_events` é append-only, com `origin: 'screen'|'agent'` e `before/after` (salário mascarado ou criptografado). — [ADR 0009](../../../technical-context/adr/0009-permissoes-no-servidor-e-auditoria.md)
6. **Operações multi-coleção usam transação.** `session.withTransaction()`, passando a `session` a todos os repositórios (ex.: proposta ganha → projeto + alocações + parcelas + auditoria). — [ADR 0002](../../../technical-context/adr/0002-mongodb-atlas-mongoose.md)
7. **Nada financeiro é editado nem apagado.** Vigências, versões enviadas, parcelas faturadas e lotes importados são imutáveis. Mudança cria nova vigência, nova revisão (grades anuais: `yearPlanPlugin`), nova versão ou reversão registrada. `archivedAt` em vez de delete; sem `deleteOne/deleteMany` em coleções financeiras. — [ADR 0008](../../../technical-context/adr/0008-versionamento-e-congelamento.md)
8. **Proposta congela no envio para aprovação.** A versão grava um snapshot de todos os insumos e do resultado; recalcular do snapshot dá o mesmo número. — [ADR 0008](../../../technical-context/adr/0008-versionamento-e-congelamento.md)
9. **Ações críticas via MCP não executam direto.** Criam `PendingAction` e devolvem `requires_confirmation`. Escritas via MCP exigem `idempotencyKey`. — [ADR 0006](../../../technical-context/adr/0006-mcp-route-handler.md)
10. **Nada longo síncrono.** Funções SSR do Amplify têm limite de tempo: deck, importação grande, exportação pesada viram job com `jobId`. — [ADR 0007](../../../technical-context/adr/0007-aws-amplify-hosting.md)

### Convenções obrigatórias

- TypeScript `strict`, sem `any`. Branded types para `Cents`, `Bp` e IDs (`PersonId`, `ProposalId`…).
- Validação com **Zod** em toda borda (Server Action, Route Handler, ferramenta MCP, linha de planilha); tipos inferidos dos schemas.
- `import 'server-only'` em tudo dentro de `src/server`.
- Código em **inglês**; textos de UI em **pt-BR** ([framework de mensagens](../../../business-context/MESSAGING_FRAMEWORK.md)).
- Fronteiras entre camadas verificadas por lint (`eslint-plugin-boundaries` + `no-restricted-imports`); `pnpm lint` falha se violadas.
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
- **Planilha MyBar 2027:** o responsável pelo produto entrega os valores exatos das células antes da execução: custo do Squad, custo dos Servidores, markup, alíquota e as células de resultado. O arquivo vai para `tests/fixtures/reference/mybar-2027.ts` só com valores **agregados**, sem salário individual.
- **Cadastros do epic-002** (já entregues): BUs, metas, cargos, tabela de referência, itens de custo, prestadores, planos e clientes.
- **MongoDB em replica set** (já existente) → `MONGODB_URI`. Variáveis de ambiente: **nenhuma nova**.
- Dependências npm: **nenhuma nova** (`decimal.js`, zod, TanStack Table e react-hook-form já instalados).
- Serviços externos: **nenhum**. Google Slides fica fora (D11).
- **ADR-011 pendente:** continua proibido gravar contrato real de pessoa em qualquer ambiente.
- **Linear: não configurado.** O rastreamento é manual, por decisão do time (igual ao epic-002). Limitação: sem subtasks por disciplina, os handoffs ficam neste diretório de session.
- **Design:** ainda sem `design/design.md`. As telas de Propostas existem só parcialmente no protótipo (`screens.pdf` 4–8); faltam lista, perda e a aba de padrões. Precisa de ciclo de design (`/cortex:design`) antes da UI.
