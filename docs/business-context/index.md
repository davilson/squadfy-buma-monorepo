# BU Manager · Contexto de Negócio

> Atualizado em 30/11/2026 · Fontes: [`docs/assets/product.md`](../assets/product.md) (19/11/2026), [`docs/assets/screens.pdf`](../assets/screens.pdf) (16 telas), entrevista com o responsável pelo produto (30/11/2026).
> Status dos documentos de origem: **embrionário**. Onde a entrevista corrigiu o `product.md`, esta pasta prevalece.

## Perfil do negócio

| Item | Valor |
|---|---|
| Produto | **BU Manager** (repositório `squadfy-buma-monorepo`) |
| Empresa | Squadfy, consultoria de produto e tecnologia organizada em unidades de negócio (BUs) |
| Natureza | **Ferramenta interna.** Não há intenção de comercializar para terceiros |
| Problema | Proposta montada à mão em planilha Google Sheets e deck no Google Slides; não há visão consolidada de margem, ocupação, pipeline e recebimentos por BU |
| Primeiro uso | **BU Heineken** (1 cliente, Heineken) |
| Escopo em 12 meses | **Somente BU Heineken.** O modelo de dados nasce multi-BU, mas sem rollout para outras BUs neste ciclo |
| Escala | ~8–15 pessoas alocadas, 4–6 projetos ativos, ~15–20 propostas/ano, 2–4 usuários |
| Prazo âncora | **Início do ano fiscal 2027**: metas e propostas de 2027 operando no sistema em janeiro/2027 |
| Usuário principal | **Diretor da BU**: monta, aprova e acompanha propostas e projetos |
| Substitui | Planilhas Google Sheets (precificação, alocação, faturamento) e decks montados à mão |

## Decisões de negócio já tomadas (entrevista 30/11/2026)

1. **Precificação real = custo + markup − desconto + imposto, por componente.** A tabela de preço por cargo vira **referência/sanidade**, não a base do preço. Isso corrige o `product.md`. Ver [Propostas e precificação](features/propostas-precificacao.md).
2. **A meta de margem da BU é comparada com a margem sobre o valor sem imposto.**
3. **O custo mensal da pessoa segue a regra da planilha atual:** ((salário reajustado + benefícios + ferramentas) × 12 + 1 salário extra) ÷ 12.
4. **Ferramenta só interna**: sem processo de venda, pricing ou go-to-market externo.
5. **Usuário do MVP = Diretor da BU** (e Diretoria geral). Gestor e Leitura continuam perfis futuros.

## Camada 1: Contexto do usuário
- [Personas](CUSTOMER_PERSONAS.md): Diretor da BU, Diretoria geral, perfis futuros e o agente de IA como "usuário delegado"
- [Jornada](CUSTOMER_JOURNEY.md): da adoção (migração da planilha) ao uso recorrente mensal
- [Voz do usuário](VOICE_OF_CUSTOMER.md): dores declaradas e hipóteses a validar

## Camada 2: Contexto de produto
- [Estratégia de produto](PRODUCT_STRATEGY.md): visão, princípios, roadmap, decisões em aberto
- [Funcionalidades](features/)
  - [Cadastros base](features/cadastros-base.md)
  - [Alocação e capacidade](features/alocacao-capacidade.md)
  - [Propostas e precificação](features/propostas-precificacao.md)
  - [Projetos, faturamento e recebimentos](features/projetos-faturamento.md)
  - [Metas e dashboard de saúde](features/dashboard-saude-bu.md)
  - [Servidor MCP para agentes](features/servidor-mcp-agentes.md)
  - [Permissões, segurança e auditoria](features/permissoes-auditoria.md)
- [Métricas de produto](PRODUCT_METRICS.md): métricas de sucesso do MVP e indicadores de negócio calculados

## Camada 3: Mercado e alternativas
- [Alternativas e cenário competitivo](COMPETITIVE_LANDSCAPE.md): planilha (status quo), PSAs de mercado, construir vs. comprar
- [Tendências do setor](INDUSTRY_TRENDS.md): PSA, agentes de IA via MCP, regulação (LGPD, reforma tributária)

## Camada 4: Contexto operacional
- [Processo comercial da BU](SALES_PROCESS.md): como a BU vende para o cliente; é o fluxo que o sistema suporta
- [Framework de mensagens](MESSAGING_FRAMEWORK.md): tom, vocabulário e glossário do produto
- [Comunicação com o usuário](CUSTOMER_COMMUNICATION.md): regras para textos da interface e respostas de agentes de IA

## Glossário rápido

| Termo | Significado |
|---|---|
| BU | Unidade de negócio da Squadfy, com diretor, metas e time próprios |
| Componente | Bloco de custo de uma proposta (Squad, Infra/cloud, Licenças, Fornecedores, Mídia/outros), cada um com markup, desconto e imposto próprios |
| Markup | % aplicado sobre o custo para chegar ao valor sem imposto. **Markup não é margem** (50% de markup = 33,3% de margem) |
| Margem sobre valor sem imposto | (Valor sem imposto − Custo) ÷ Valor sem imposto. **É a leitura comparada com a meta da BU** |
| Alocação reservada / confirmada | % de uma pessoa comprometida com proposta ganha (reservada) ou projeto em execução (confirmada) |
| Ociosidade | Custo da parte não alocada de uma pessoa; fica na BU de origem |
| Pipeline ponderado | Σ (valor da proposta × probabilidade de ganho) das propostas abertas |
| Realizado | Horas por pessoa e projeto importadas mensalmente via planilha |
