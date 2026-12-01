# Project Briefing · BU Manager

> Gerado por `/docs-commands:discover` em 2026-11-30 · atualizado por `/engineer:discover` em 2026-12-01 · Framework Cortex v2.0.0
> Índice mestre do briefing técnico, carregado pelo `/cortex:boot`.

## Status do projeto

| Item | Valor |
|---|---|
| Produto | BU Manager — gestão financeira e comercial das BUs da Squadfy |
| Repositório | `squadfy-buma-monorepo` (app único; "monorepo" é histórico) |
| Fase | **Em desenvolvimento.** Entregues o epic-001 (fundação: login por convite, perfis, auditoria) e o epic-002 (cadastros base e metas, QA de design aprovado). Ainda não está em produção. |
| Stack | Next.js 16 + MongoDB/Mongoose 9 + Better Auth + Node 22 (Amplify planejado) |
| Escopo 12 meses | Somente BU Heineken; 2–4 usuários |
| Prazo âncora | Fases 1 e 2 em produção até janeiro/2027 |
| ADRs | 10 aceitas (9 de impacto alto), 2 emendadas · 4 decisões pendentes (ADR-011 bloqueia salário real) |
| Regras críticas | 10 |
| Frontend Lovable | Não (UI própria com shadcn/ui) |
| Testes | 341 Vitest (unitário, integração, permissão) + 16 E2E Playwright · sem CI |
| Time | **TO BE COMPLETED** |

**Resumo:** substituir planilhas de precificação, alocação e faturamento por um app com motor de precificação determinístico (paridade de centavos com a planilha), histórico imutável, privacidade de salário garantida no servidor e servidor MCP com as mesmas permissões da tela. Detalhes em [project_charter.md](project_charter.md).

## Arquivos do briefing

| Arquivo | Conteúdo | Quando ler |
|---|---|---|
| [briefing/critical-rules.md](briefing/critical-rules.md) | 10 regras não-negociáveis + checklist | **Sempre** (copiado para todo `context.md`) |
| [briefing/adrs-summary.md](briefing/adrs-summary.md) | 10 ADRs por categoria, decisões pendentes | Antes de qualquer decisão de arquitetura |
| [briefing/tech-stack.md](briefing/tech-stack.md) | Stack detectada (versões) e ferramentas de teste | Setup e escolha de bibliotecas |
| [briefing/backend-conventions.md](briefing/backend-conventions.md) | Camadas, dependências, nomenclatura, exemplos | Antes de escrever código |

## Contexto técnico completo

- [index.md](index.md) — visão geral técnica
- [CODEBASE_GUIDE.md](CODEBASE_GUIDE.md) — estrutura e coleções MongoDB
- [CLAUDE.meta.md](CLAUDE.meta.md) — guia para IA (regras, padrões, armadilhas)
- [BUSINESS_LOGIC.md](BUSINESS_LOGIC.md) — fórmulas, estados, invariantes
- [API_SPECIFICATION.md](API_SPECIFICATION.md) — Server Actions, Route Handlers, ferramentas MCP
- [ARCHITECTURE_CHALLENGES.md](ARCHITECTURE_CHALLENGES.md) — 10 riscos priorizados
- [CONTRIBUTING.md](CONTRIBUTING.md) · [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

## Guia por tipo de feature

| Feature | Ler primeiro | ADRs-chave | Testes obrigatórios |
|---|---|---|---|
| Fórmula / cálculo (preço, custo, margem, rateio) | BUSINESS_LOGIC | 0003, 0004, 0010 | Unitário + caso de referência |
| Cadastro com vigência (pessoa, tabela, meta) | BUSINESS_LOGIC, CODEBASE_GUIDE | 0008, 0009 | Integração + permissão |
| Fluxo de proposta (aprovação, ganha/perdida) | BUSINESS_LOGIC, API_SPECIFICATION | 0002, 0008, 0010 | Integração (transação) + E2E |
| Tela / dashboard | design-context, API_SPECIFICATION | 0004, 0009 | Permissão (não vaza salário) |
| Ferramenta MCP | API_SPECIFICATION | 0005, 0006, 0009 | Permissão por perfil + `PendingAction` |
| Importação / exportação / deck | ARCHITECTURE_CHALLENGES §1 | 0006, 0007 | Integração; execução assíncrona |
| Auth / perfis | business-context/features/permissoes-auditoria | 0005, 0009 | E2E login (sem 2FA) |

## Riscos de alta prioridade

1. **Criptografia de salário sem decisão (ADR-011).** Bloqueia valores reais de contrato.
2. **Sem CI nem deploy:** não há `.github/workflows` nem `amplify.yml`. A verificação é só local.
3. Tarefas longas no limite de tempo do Amplify (processamento assíncrono ainda sem ADR).
4. Dados financeiros relacionais em MongoDB (integridade nos serviços).
5. Paridade de arredondamento: `ROUND_HALF_UP` adotado. Falta conferir contra a planilha de precificação.
6. Prazo de janeiro/2027 (fases 1 e 2 em produção).

## Manutenção

- Rodar `/engineer:discover` de novo após mudanças de arquitetura. Exemplos: MCP, jobs, Amplify, CI ou uma nova camada.
- Rodar também quando uma ADR for criada, alterada ou substituída (ex.: as 4 pendentes).
- O comando é incremental: preserva o que já existe.
- Depois de atualizar, rodar `/cortex:boot` para invalidar o cache.
