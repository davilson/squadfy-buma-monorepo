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
- Aprovação só do diretor da BU; comentário obrigatório abaixo da meta; reprovada volta a rascunho.
- Custos, markup, imposto e versões **congelados no envio para aprovação**.
- Mudança de valor depois da aprovação → volta para "em aprovação".
- Probabilidade de ganho, validade com alerta, motivo de perda obrigatório.

**Apresentação**
- Deck no Google Slides com a identidade Squadfy (escopo, time, prazo, preço); link gravado na proposta e na versão (D11 em aberto).

**Ao ganhar** (tela Registrar decisão)
- Uma única confirmação cria **projeto + alocações reservadas + cronograma de faturamento**. Conflitos de alocação aparecem antes de confirmar.

## Decisões em aberto
D4 (desconto antes do gross-up?), D5 (alíquota fixa ou parametrizada; reforma tributária), D6 (markup padrão/piso por componente), D11 (deck).

## Sucesso
- MyBar 2027 precificada no sistema com valor igual ao da planilha.
- Tempo de rascunho até aprovada em horas.
- 0 propostas abaixo da meta aprovadas sem justificativa.

## Notas para IA
- MCP: `list_proposals`, `get_proposal`, `simulate_proposal` (leitura); `create_proposal`, `update_proposal`, `submit_for_approval`, `approve_proposal`*, `reject_proposal`*, `set_proposal_status`* (ganha), `generate_proposal_deck` (* = ação crítica).
- Sempre informe a base da margem e a distância da meta em pp.
- Prefira `simulate_proposal` para "e se"; crie cenário só se o usuário pedir.
