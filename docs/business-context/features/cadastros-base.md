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

**Prestadores** (atualizado em 01/12/2026 — todos PJ)
- Cargo + nível e BU; plano anual por **ano fiscal**: valor de contrato em 12 meses + itens de custo vinculados mês a mês. A 13ª nota é paga em dezembro, igual ao contrato de dezembro.
- Custo mensal **diluído** = (contrato no ano + 13ª nota + itens no ano) ÷ 12. Exemplo: R$ 8.400 × 12 + R$ 8.400 + R$ 2.500 × 12 = 139.200/ano = **R$ 11.600/mês** (R$ 72,50/h).
- Custo/hora = custo mensal ÷ 160 h (D8).
- Status: ativo, desligado, em contratação (vaga prevista para propostas).
- Histórico de custo e de alocações.
- Mudança de custo avisa e recalcula propostas em **rascunho**; propostas enviadas para aprovação mantêm o custo congelado.

**Cargos e tabela de preço de referência**
- Cargos com nível (Júnior, Pleno, Sênior), catálogo global.
- Preço de referência por cargo e nível em **12 meses por ano fiscal** (R$/hora = mês ÷ 160 h). Cada salvamento é uma revisão da tabela inteira; o ano novo nasce de uma cópia com reajuste % opcional (D7).
- Margem implícita (preço de referência vs. custo médio do cargo), com destaque abaixo de 35%.
- **Papel:** referência e sanidade. **Não é a base do preço da proposta** (decisão de 30/11/2026).

**Itens de custo (ferramentas e benefícios)**
- Catálogo global único com tipo (ferramenta ou benefício), fornecedor e observação; preço **por pessoa** em 12 meses por ano fiscal (D2).

**Clientes**
- Dados fiscais (CNPJ), contatos; histórico de propostas, projetos e recebimentos. A BU Heineken tem 1 cliente.

## Regras de negócio
- Nada financeiro é apagado: arquivar ou versionar.
- Perfil genérico usa o custo médio das pessoas ativas no cargo.
- Publicar tabela de referência e alterar salário são **ações críticas** (confirmação em duas etapas via agente).
- Editar tabela de preço e metas: só a Diretoria geral.

## Decisões em aberto
Nenhuma — D2, D3, D7 e D8 resolvidas em 01/12/2026 (ver PRODUCT_STRATEGY). Criptografia do valor de contrato: ADR-011 pendente.

## Sucesso
100% das pessoas da BU com custo vigente; custo do sistema = custo da planilha para todas as pessoas.

## Notas para IA
- Ferramentas MCP: `get_price_table`, `list_people`, `list_tools`, `list_clients`, `upsert_person`, `upsert_tool`, `publish_price_table`, `set_bu_goal`.
- `list_people` nunca retorna salário para quem não tem permissão; retorna custo agregado ou nada.
