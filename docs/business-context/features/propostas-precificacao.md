# Propostas e precificação

**Fase:** 2 · Propostas · **Módulo:** 3 · **Telas:** Propostas (kanban/lista), Detalhe da proposta, Precificação (MyBar 2027), Comparar cenários, Registrar decisão

## Propósito

Montar a proposta a partir de componentes, time e prazo, e calcular custo, valor, imposto e margem **antes** de qualquer apresentação ser criada. É o coração do produto e o principal substituto da planilha.

## Modelo de precificação (decisão de 30/11/2026)

**Custo + markup − desconto + imposto, por componente.** Isso substitui o "preço de tabela por cargo" do `product.md`.

```
Custo do componente        = Σ itens (custo mensal × % dedicação × meses) + custos diretos
Valor sem imposto          = Custo × (1 + markup) − desconto
Valor do contrato          = Valor sem imposto ÷ (1 − alíquota)            [gross-up]
Lucro bruto                = Valor sem imposto − Custo
Margem s/ valor s/ imposto = Lucro bruto ÷ Valor sem imposto              ← comparada à meta
Margem s/ contrato         = Lucro bruto ÷ Valor do contrato
```

**Exemplo verificado (MyBar 2027, 12 meses):**

| Componente | Custo | × 1,5 (markup 50%) | ÷ 0,8 (imposto 20%) |
|---|---|---|---|
| Squad | R$ 861.927,50 | R$ 1.292.891 | R$ 1.616.114 |
| Servidores | R$ 56.471 | R$ 84.706 | R$ 105.882 |
| **Total** | **R$ 918.398** | **R$ 1.377.597** | **R$ 1.721.996** |

Lucro bruto R$ 459.199 → **33,3% sobre o valor sem imposto** (meta 35%) e 26,7% sobre o contrato. Markup de 50% = margem de 33,3%: **markup não é margem**.

**Tabela de preço por cargo:** só referência. Sinaliza quando o valor de um item se afasta muito do preço de referência do cargo.

## Capacidades

**Montagem**
- Cliente, BU, modelo de contrato (alocação mensal, escopo fechado, banco de horas), duração.
- **Componentes:** Squad, Infra/cloud, Licenças e ferramentas, Fornecedores/terceiros, Mídia/outros. Cada um com markup, desconto e imposto próprios.
- Componente Squad: pessoa nomeada ou perfil genérico (Júnior/Pleno/Sênior, custo médio do cargo) ou vaga a contratar; % de atuação; meses.
- Disponibilidade da pessoa direto na montagem (livre, % ocupada, contratar).
- Templates (ex.: squad padrão).
- **Renovação:** vínculo ao contrato anterior, diferença em R$ e % e **motivo obrigatório** quando o valor cai.
- Exportar planilha; links de documentação e proposta comercial.

**Cálculo e simulação**
- Cascata do custo ao valor do contrato (custo do time → fornecedores → markup → desconto → imposto → contrato).
- Três leituras de margem; alerta abaixo da meta da BU.
- Desconto em % ou R$ com impacto na margem.
- **Cenários** lado a lado (completo, enxuto, com desconto), com FTE, lucro bruto, distância da meta em pp e riscos; versões numeradas.

**Funil e aprovação** (ver [Processo comercial](../SALES_PROCESS.md))
- Rascunho → Em aprovação → Aprovada → Enviada → Em negociação → Ganha | Perdida.
- Aprovação só do diretor da BU; comentário obrigatório abaixo da meta ou sem meta; reprovação exige comentário e cria a versão N+1 em rascunho.
- Custos, markup, imposto e versões **congelados no envio para aprovação**.
- Mudança depois da aprovação (aprovada, enviada ou em negociação) → "Revisar": cria a versão N+1 em rascunho, que precisa de novo envio para aprovação.
- Probabilidade de ganho, validade com alerta, motivo de perda obrigatório.

**Apresentação**
- Deck no Google Slides com a identidade Squadfy (escopo, time, prazo, preço); link gravado na proposta e na versão (D11 em aberto).

**Ao ganhar** (tela Registrar decisão)
- Uma única confirmação cria **projeto + alocações reservadas + cronograma de faturamento**. Conflitos de alocação aparecem antes de confirmar.

## Decisões
- ~~D4~~ **Resolvida 01/12/2026:** desconto antes do gross-up, sobre o valor sem imposto; em % ou em R$.
- ~~D5~~ **Resolvida 01/12/2026:** alíquota padrão de 20% por ano fiscal, em grade com revisão (Cadastros › Precificação), editável por componente na proposta. Ano sem padrão herda do último ano anterior; sem nenhum, 20% / 50%.
- ~~D6~~ **Resolvida 01/12/2026:** markup padrão por tipo de componente e por ano fiscal, editável; sem piso. O controle é o alerta abaixo da meta + comentário obrigatório na aprovação.
- D11 (deck) continua em aberto.

## Entregue no epic-003
- **Padrões de precificação** por ano fiscal (alíquota e markup por componente), com revisão e cópia N → N+1, em Cadastros › Precificação.
- **Proposta:** BU, cliente, título, modelo de contrato, mês de início, duração, probabilidade, validade, links (documentação e proposta comercial), renovação e arquivamento do rascunho.
- **Versões e cenários:** 1 a 4 cenários ativos por versão, exatamente 1 principal; criar vazio ou duplicado, renomear, definir o principal, arquivar.
- **Montagem:** componentes com markup, desconto (% ou R$) e alíquota próprios; itens do Squad (pessoa nomeada da BU da proposta, perfil genérico ou vaga, com custo médio do cargo + nível na BU da proposta); custos diretos mensais ou únicos.
- **Custo por ano fiscal:** cada mês usa o custo do seu ano; ano sem custo usa o último ano anterior com alerta; sem nenhum, o envio fica bloqueado.
- **Cálculo:** cascata, três leituras de margem, distância da meta em pp, FTE e alertas (abaixo da meta, sem meta, ano sem custo, referência > 20% abaixo, validade, renovação menor). Comparação de cenários lado a lado.
- **Funil:** `draft → in_approval → approved → sent → negotiating → won`, `lost` de qualquer status aberto; congelamento da versão inteira no envio; histórico de versões e decisões.
- **Permissão** `proposal.view` (Diretoria geral: todas; Diretor da BU, Gestor e Leitura: própria BU). Sem `person.salary.view` na BU, a tela não recebe custo por pessoa nem o alerta de referência.
- **Caso MyBar 2027 provisório** (`tests/fixtures/reference/mybar-2027.ts`): a paridade centavo a centavo aguarda os valores exatos da planilha.

## Fora do epic-003
- **Deck no Google Slides** (D11): épico próprio. Só o campo de link da proposta comercial.
- **Ganha → projeto + alocações reservadas + cronograma de parcelas:** Fase 3. Aqui "ganha" grava só status, data e versão.
- **Disponibilidade da pessoa e conflitos de alocação** na montagem: épico de alocação e capacidade.
- **Ferramentas MCP** de propostas, `PendingAction` e `idempotencyKey`: Fase 5. Os serviços já recebem `actor.origin`.
- Templates de squad, exportação e importação de planilha, job de vencimento e notificações, regime tributário/CBS/IBS, pessoa compartilhada entre BUs (D9).

## Sucesso
- MyBar 2027 precificada no sistema com valor igual ao da planilha.
- Tempo de rascunho até aprovada em horas.
- 0 propostas abaixo da meta aprovadas sem justificativa.

## Notas para IA
- MCP: `list_proposals`, `get_proposal`, `simulate_proposal` (leitura); `create_proposal`, `update_proposal`, `submit_for_approval`, `approve_proposal`*, `reject_proposal`*, `set_proposal_status`* (ganha), `generate_proposal_deck` (* = ação crítica).
- Sempre informe a base da margem e a distância da meta em pp.
- Prefira `simulate_proposal` para "e se"; crie cenário só se o usuário pedir.
