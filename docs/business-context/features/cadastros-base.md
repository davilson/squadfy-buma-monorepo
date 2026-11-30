# Cadastros base

**Fase:** 1 · Fundação · **Módulo:** 1 · **Tela:** Cadastros e metas (abas Tabela de preço, Pessoas, Cargos, Ferramentas, Clientes, BUs e metas)

## Propósito

Alimentar todos os cálculos de custo, preço e margem. Custo e preço de referência são **versionados por vigência**, para que números do passado nunca mudem.

## Capacidades

**BUs e metas**
- Criar, editar e arquivar BUs, com diretor responsável.
- Meta anual de receita (R$) e margem (%) por BU, com quebra mensal opcional. **A meta de margem é sobre o valor sem imposto.**
- Limites do semáforo por indicador e por BU.
- *Prioridade:* metas 2027 da BU Heineken precisam estar no sistema antes de jan/2027.

**Pessoas**
- Cargo, salário, reajuste, benefícios e ferramentas; cada mudança gera nova vigência.
- Custo mensal calculado pela regra da planilha:
  `((salário × (1 + reajuste) + benefícios + ferramentas) × 12 + salário × (1 + reajuste)) ÷ 12`
  Exemplo: R$ 8.000 + 5% = 8.400 → (8.400 + 500 + 2.000) × 12 + 8.400 = 139.200/ano = **R$ 11.600/mês**.
- Custo/hora = custo mensal ÷ horas úteis do mês (D8 em aberto: 160 h fixo ou calendário).
- Status: ativo, desligado, em contratação (vaga prevista para propostas).
- Histórico de custo e de alocações.
- Mudança de custo avisa e recalcula propostas em **rascunho**; propostas enviadas para aprovação mantêm o custo congelado.

**Cargos e tabela de preço de referência**
- Cargos com nível (Júnior, Pleno, Sênior).
- Preço de referência por cargo (R$/mês e R$/hora = mês ÷ 160 h), versionado (v2026.2 vigente desde 01/07/2026; rascunho v2027.1 com reajuste de 6%).
- Margem implícita (preço de referência vs. custo médio do cargo), com destaque abaixo de 35%.
- **Papel:** referência e sanidade. **Não é a base do preço da proposta** (decisão de 30/11/2026).

**Ferramentas e licenças**
- Custo mensal, fornecedor, responsável; vínculo a propostas e projetos.

**Clientes**
- Dados fiscais (CNPJ), contatos; histórico de propostas, projetos e recebimentos. A BU Heineken tem 1 cliente.

## Regras de negócio
- Nada financeiro é apagado: arquivar ou versionar.
- Perfil genérico usa o custo médio das pessoas ativas no cargo.
- Publicar tabela de referência e alterar salário são **ações críticas** (confirmação em duas etapas via agente).
- Editar tabela de preço e metas: só a Diretoria geral.

## Decisões em aberto
D2 (benefícios/ferramentas/reajuste fixos ou por pessoa), D3 (regra para PJ), D7 (reajuste da tabela), D8 (horas úteis).

## Sucesso
100% das pessoas da BU com custo vigente; custo do sistema = custo da planilha para todas as pessoas.

## Notas para IA
- Ferramentas MCP: `get_price_table`, `list_people`, `list_tools`, `list_clients`, `upsert_person`, `upsert_tool`, `publish_price_table`, `set_bu_goal`.
- `list_people` nunca retorna salário para quem não tem permissão; retorna custo agregado ou nada.
