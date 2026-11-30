# BU Manager · Contexto Técnico

> Atualizado em 30/11/2026. **Projeto greenfield: ainda não há código.** Este contexto registra as decisões tomadas na entrevista técnica de 30/11/2026 e a arquitetura-alvo. Os caminhos de arquivo descrevem a estrutura **planejada**. Atualize este contexto quando o código existir (rode `/docs-commands:discover`).

## Perfil do projeto

| Item | Valor |
|---|---|
| Produto | BU Manager: gestão financeira e comercial das BUs da Squadfy (ver [contexto de negócio](../business-context/index.md)) |
| Repositório | `squadfy-buma-monorepo`: **app único** Next.js (o nome "monorepo" é histórico) |
| Linguagem | TypeScript (strict) |
| Framework | Next.js full-stack (App Router, Server Components, Server Actions, Route Handlers) |
| UI | shadcn/ui + Tailwind CSS · TanStack Table · Recharts · tema escuro |
| Banco | MongoDB Atlas (replica set) + Mongoose · validação com Zod |
| Dinheiro | Inteiros em **centavos**; percentuais em **basis points**; `decimal.js` nos cálculos |
| Auth | Better Auth: Google Workspace SSO, 2FA (TOTP), OAuth 2.1 provider para MCP |
| Agentes | Servidor MCP em Route Handler (`/api/mcp`, Streamable HTTP, sem estado) |
| Hospedagem | AWS Amplify Hosting (main → prod, staging, previews por PR) |
| CI | GitHub Actions: lint, typecheck, testes |
| Testes | Vitest (domínio + integração) · testes de permissão · Playwright (E2E) |
| Escopo de 12 meses | Somente BU Heineken; poucos usuários (2–4) |
| Prazo âncora | Metas e propostas de 2027 operando em janeiro/2027 |
| Time | **TO BE COMPLETED**: tamanho e papéis do time de desenvolvimento |

## Camada 1: Contexto central
- [Project Charter](project_charter.md)
- [Architecture Decision Records](adr/)

## Camada 2: Contexto otimizado para IA
- [Guia de desenvolvimento para IA](CLAUDE.meta.md)
- [Guia do codebase](CODEBASE_GUIDE.md)

## Camada 3: Contexto de domínio
- [Lógica de negócio](BUSINESS_LOGIC.md): fórmulas, estados, invariantes
- [Especificação de API](API_SPECIFICATION.md): Server Actions, Route Handlers, ferramentas MCP

## Camada 4: Fluxo de desenvolvimento
- [Fluxo de contribuição](CONTRIBUTING.md)
- [Troubleshooting](TROUBLESHOOTING.md)
- [Desafios de arquitetura](ARCHITECTURE_CHALLENGES.md)

## Regras críticas (resumo)

1. **Nunca usar `number` de ponto flutuante para dinheiro.** Centavos inteiros e `decimal.js`; arredondar só no resultado final.
2. **Regra de cálculo só em `src/domain/`**: funções puras, sem I/O, cobertas por casos de referência da planilha.
3. **Toda leitura e escrita passa pela camada de serviços**, que aplica permissão e auditoria. Tela e MCP usam o mesmo serviço.
4. **Salário individual nunca sai do servidor** para perfil sem permissão, nem na tela nem pelo MCP.
5. **Nada financeiro é apagado**; versionar ou arquivar. Propostas congelam custos no envio para aprovação.
6. **Operações multi-documento** (ex.: proposta ganha) rodam em **transação** MongoDB.
7. **Ações críticas via agente** exigem confirmação em duas etapas.
