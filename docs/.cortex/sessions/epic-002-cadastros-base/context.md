# Context: Cadastros base (BUs e metas, cargos e tabela de referência, itens de custo, prestadores, clientes)

## Objetivo
A Diretoria geral e o Diretor da BU cadastram, no sistema e por ano fiscal, as metas da BU, a tabela de preço de referência por cargo, os itens de custo (ferramentas e benefícios) e os prestadores com valor de contrato e itens mês a mês. O sistema calcula o custo mensal diluído de cada prestador com paridade de centavos com a planilha (caso de referência: R$ 11.600,00/mês). Todo valor de contrato fica oculto para quem não tem `person.salary.view`, e toda gravação cria revisão imutável auditada na mesma transação. Tudo isso é verificado por testes unitários, de integração, de permissão e E2E rodando com `pnpm verify` e `pnpm test:e2e`.

## Escopo
**Incluído:**
1. **Primitivas de dinheiro** (`src/domain/money`): `Cents` e `Bp` (branded), aritmética com `decimal.js`, arredondamento único no fim (meio para longe do zero, como o `ROUND` do Google Sheets), parse e formatação BRL.
2. **Ano fiscal e grade mensal** (`src/domain/fiscal`): ano fiscal = ano civil; `MonthlyGrid<T>` com 12 posições (jan–dez); cópia de grade de um ano para o seguinte, com reajuste % opcional.
3. **Revisões de grade anual**: cada gravação de uma grade (metas, tabela de referência, preço de item, plano do prestador) cria uma **revisão nova e imutável**; a anterior recebe `supersededAt`. Histórico de revisões consultável na tela.
4. **BUs e metas**:
   - CRUD de BUs: criar, editar nome e diretor responsável, arquivar.
   - Meta por BU e ano fiscal: receita mensal (12 colunas, anual = soma, com atalho "distribuir anual igualmente") e meta de margem anual (Bp, **sobre o valor sem imposto**).
   - Limites de semáforo dos 4 indicadores do dashboard (margem, ocupação, receita vs. meta, recebimentos em atraso).
   - Criar o ano N+1 a partir do ano N.
5. **Cargos**: cargo + nível (Júnior, Pleno, Sênior), globais. Criar, editar e arquivar.
6. **Tabela de preço de referência**, global, por ano fiscal:
   - Preço mensal (R$/mês) por cargo e nível, em 12 colunas; R$/hora = mês ÷ 160 h.
   - Margem implícita por mês (preço de referência vs. custo médio diluído dos prestadores ativos no cargo e nível), destacada abaixo de 35%. Visível só para quem tem `person.salary.view`.
   - Criar o ano N+1 a partir do ano N com reajuste % opcional.
7. **Itens de custo** (catálogo global, coleção única com `type`: `tool` | `benefit`):
   - Nome, tipo, fornecedor e observação.
   - Custo mensal **por pessoa** em 12 colunas por ano fiscal.
   - Criar, editar, arquivar e copiar o ano.
8. **Prestadores** (PJ), cada um de uma BU:
   - Cadastro: nome, e-mail (opcional), cargo + nível, BU, status (`active` | `hiring` | `offboarded`), datas de início e fim.
   - **Plano anual do prestador**: valor de contrato em 12 colunas mais os itens vinculados **em cada mês**. A 13ª nota é calculada igual ao contrato de dezembro.
   - Resumo de custo: contrato anual, 13ª nota, itens no ano, custo anual, **custo mensal diluído** e custo/hora.
   - Criar o ano N+1 a partir do ano N (contrato e itens mês a mês).
9. **Clientes** (globais): nome, razão social, CNPJ validado e único, contatos (nome, e-mail, telefone, papel). Criar, editar, arquivar.
10. **Permissões**:
    - Novas ações `registry.view` e `registry.edit`.
    - Serializador de prestador que remove contrato, custo individual e custo médio para quem não tem `person.salary.view`.
    - Inclusão de `contract` no regex de redaction.
11. **Tela "Cadastros e metas"** (`/cadastros`): abas BUs e metas, Cargos, Tabela de referência, Itens de custo, Prestadores e Clientes, com seletor de ano fiscal e item na sidebar.
12. **Seed de desenvolvimento** com dados **fictícios** (cargos, itens, 3 prestadores, cliente fictício, metas) para dev/E2E.
13. **Testes**:
    - Unitários de domínio, com caso de referência em `tests/fixtures/reference`.
    - Integração por serviço.
    - Permissão (perfil × ação e "não retorna contrato").
    - E2E da tela.
14. **Docs**: atualizar `BUSINESS_LOGIC.md §1`, `features/cadastros-base.md`, `PRODUCT_STRATEGY.md` (D2, D3, D7 e D8 resolvidas) e o glossário com o modelo novo.

**Excluído:**
- **Criptografia de valor de contrato em repouso (ADR-011)**: adiada por decisão de produto (01/12/2026). Até a ADR-011 ser aceita, é **proibido** gravar valores reais de contrato em qualquer ambiente, inclusive produção.
- Alocação e capacidade, rateio, ociosidade e pessoa compartilhada entre BUs (D9) → próximo épico.
- Propostas, precificação, alerta de sanidade de preço vs. tabela → Fase 2.
- Recalcular propostas em rascunho quando o custo muda (não há propostas ainda) → Fase 2.
- Histórico de propostas, projetos e recebimentos do cliente → Fases 2 e 3.
- Importação da planilha atual (migração em lote) → épico próprio, depois da ADR-011.
- Ferramentas MCP (`list_people`, `upsert_person`, `publish_price_table` etc.), `PendingAction` e confirmação em duas etapas → Fase 5.
- Exportação de cadastros em planilha.
- Calendário de feriados / horas úteis variáveis (D8 decidiu 160 h fixas).
- Bloqueio de edição de meses passados (toda alteração gera revisão auditada; travar mês fica para depois).
- Deploy no Amplify e CI.
- Perfis Gestor e Leitura atribuíveis (a matriz declara as ações novas para eles, mas não são atribuíveis).
- Correção das 4 divergências de design do epic-001 (fica com o Designer via `/cortex:design-update`).

## Regras de Negócio
1. Dinheiro em `Cents` (inteiro) e percentuais em `Bp`. Arredondar só no resultado final, para centavos, meio para longe do zero. — ADR 0003; regra crítica 1
2. **Ano fiscal = ano civil** (jan–dez). Toda grade tem 12 posições, índice 0 = janeiro. — decisão 01/12/2026
3. **Todos os prestadores são PJ.** O contrato tem um valor por mês do ano fiscal (pode variar mês a mês) e é pago em 13 notas: uma por mês e uma extra em dezembro, **de valor igual ao contrato de dezembro**. — decisão D3 01/12/2026
4. **Itens de custo** são um catálogo global único com `type` `tool` (ferramenta) ou `benefit` (benefício), com custo mensal **por pessoa** em 12 colunas por ano fiscal. Um item sem preço cadastrado no ano não pode ser vinculado nesse ano. — decisão D2 01/12/2026
5. O **vínculo item × prestador é mensal**: o plano do prestador guarda, para cada mês, a lista de itens. Cada item vinculado num mês soma ao custo do prestador o custo do item naquele mês. — decisão D2 01/12/2026
6. Não existe campo de reajuste no prestador: aumento de contrato é registrado na grade, a partir do mês em que vale. — decisão D2 01/12/2026
7. **Custo do prestador no ano fiscal:**
   - `contratoAnual = Σ contrato[m]`
   - `décimaTerceira = contrato[dez]`
   - `itensAnual = Σ_m Σ_{item ∈ itens[m]} preçoItem[item][m]`
   - `custoAnual = contratoAnual + décimaTerceira + itensAnual`
   - **`custoMensal = custoAnual ÷ 12`** (diluído; é o custo usado em precificação e rateio)
   - `custoHora = custoMensal ÷ 160`
   - Arredondamento só no resultado exibido/gravado.
   - Caso de referência: contrato R$ 8.400 × 12 meses, itens R$ 2.500/mês → 100.800 + 8.400 + 30.000 = 139.200 → **R$ 11.600,00/mês**, **R$ 72,50/h**.
   - — BUSINESS_LOGIC §1 (revisado); decisões D2, D3 e D8
8. Horas úteis do mês = **160 h fixas**. — decisão D8 01/12/2026
9. **Tabela de preço de referência** global, por cargo + nível e ano fiscal, em 12 colunas (R$/mês); R$/h = mês ÷ 160. É **referência e sanidade**, não a base do preço da proposta. — decisão D7 01/12/2026; decisão de 30/11/2026
10. **Margem implícita** = (preço de referência − custo médio) ÷ preço de referência, por mês. O custo médio é o custo mensal diluído dos prestadores `active` naquele cargo e nível no ano. Fica destacada abaixo de 35% (3.500 bp) e mostra "Sem base" quando não há prestador. — features/cadastros-base.md
11. A margem implícita e o custo médio **só aparecem para quem tem `person.salary.view`**, porque um cargo com uma pessoa só revelaria o contrato dela. O custo médio considera apenas prestadores das BUs em que o actor vê salário. — regra crítica 4; decisão de spec 01/12/2026
12. **Novo ano fiscal a partir do anterior:**
    - Cada grade (meta, tabela de referência, preço de item, plano de prestador) pode ser criada para o ano N+1 copiando o ano N mês a mês.
    - A tabela de referência e os preços de item aceitam reajuste % opcional na cópia, arredondado por célula.
    - Prestadores `offboarded` não são copiados.
    - Não sobrescreve um ano que já existe.
    - — decisão 01/12/2026
13. **Grades são imutáveis por revisão:**
    - Salvar uma grade cria revisão `n+1`; a revisão anterior recebe `supersededAt`, e nenhum outro campo dela muda.
    - Existe no máximo uma revisão vigente por (entidade, ano).
    - Nada é apagado; cadastros usam `archivedAt`.
    - — ADR 0008; regra crítica 7
14. **Metas por BU e ano fiscal:**
    - Receita em 12 colunas (anual = soma), **medida sobre o valor sem imposto** (decisão 01/12/2026), e meta de margem anual em Bp, **comparada com a margem sobre o valor sem imposto**.
    - Limites do semáforo por indicador: margem, ocupação e receita vs. meta em Bp (verde ≥ x, amarelo ≥ y, x ≥ y); recebimentos em atraso em Cents (verde ≤ x, amarelo ≤ y, x ≤ y).
    - — features/dashboard-saude-bu.md; business-context/index.md (decisão 2)
15. **Permissões:**
    - BUs, metas e tabela de referência → `pricing.edit` (só Diretoria geral).
    - Cargos, itens, prestadores e clientes → `registry.edit`: Diretoria geral em tudo; Diretor da BU em prestadores da própria BU e no catálogo global.
    - Leitura → `registry.view`.
    - Contrato, custo individual e custo médio → `person.salary.view`.
    - — permissoes-auditoria.md; decisão 01/12/2026
16. Para quem não tem `person.salary.view` no prestador, o serviço devolve o prestador **sem** contrato, 13ª nota, custo anual, custo mensal e custo/hora. Os campos nem existem no DTO, e o mesmo vale para erro, log e auditoria. — regra crítica 4; ADR 0009
17. Diretor da BU só cria, edita e vê prestadores das próprias BUs. Prestador de outra BU responde `forbidden`/`not_found` sem revelar que existe. — ADR 0009; API_SPECIFICATION.md
18. Toda escrita grava `audit_events` na mesma transação, com `before`/`after`; valores de contrato aparecem redigidos. — ADR 0009; regra crítica 5
19. Edição concorrente com `version` (cadastro) ou `revision` (grade) desatualizada falha com `conflict`. — API_SPECIFICATION.md
20. **Arquivamento:**
    - BU não pode ser arquivada com prestador `active` ou `hiring`.
    - Cargo não pode ser arquivado com prestador `active` ou `hiring` nele.
    - Item arquivado não pode ser vinculado a meses futuros, mas os vínculos passados permanecem.
    - — decisão de spec 01/12/2026
21. CNPJ é validado pelos dígitos verificadores e único entre clientes não arquivados. — decisão de spec 01/12/2026
22. Prestador `hiring` (vaga em contratação) aceita contrato estimado no plano, mas **não entra no custo médio** do cargo, que considera só `active`. — features/cadastros-base.md ("perfil genérico usa o custo médio das pessoas ativas")
23. Valores de contrato em dev, preview, staging e produção são **fictícios** até a ADR-011 ser aceita. — CLAUDE.meta.md; decisão 01/12/2026

## Regras Críticas do Projeto
> Cópia integral de `docs/technical-context/briefing/critical-rules.md` (links ajustados ao caminho da session).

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
- Código em **inglês**; textos de UI em **pt-BR** ([framework de mensagens](../../../business-context/MESSAGING_FRAMEWORK.md)).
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
- **Nova dependência npm:** `decimal.js`, com versão exata fixada no `package.json` (publicada há mais de 2 semanas).
- **MongoDB em replica set** (já existente): local via Docker ou `mongodb-memory-server` nos testes → `MONGODB_URI`.
- Variáveis de ambiente: **nenhuma nova**.
- Serviços externos: **nenhum** (AWS KMS só com a ADR-011).
- **Bloqueio de dado real:** ADR-011 (criptografia de contrato) **pendente**. Sem ela não se cadastram valores reais.
- Linear: **não configurado** neste projeto. O rastreamento é manual (limitação registrada).
- Design: **sem `design.md`** nesta session. As telas seguem `docs/design-context/`; o Designer deve validar o padrão de grade mensal.
