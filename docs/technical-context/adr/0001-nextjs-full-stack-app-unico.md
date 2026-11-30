# ADR 0001 · Next.js full-stack em app único

**Status:** Aceito · 30/11/2026

## Contexto
Ferramenta interna, poucos usuários (2–4), escopo de 12 meses em uma BU e prazo apertado (jan/2027). O sistema precisa de UI rica (tabelas, gráficos), API para a própria UI, servidor MCP e regras de cálculo compartilhadas entre tela e agente.

## Decisão
Um único app **Next.js (App Router) em TypeScript** concentra UI, Server Actions, Route Handlers (auth, MCP, jobs, exportações) e domínio. Não há monorepo de pacotes. A separação acontece **por pastas** (`src/domain`, `src/server`, `src/app`), com regras de import que serão verificadas por lint.

## Consequências
- ✅ Um deploy, um pipeline, tipos compartilhados sem publicação de pacotes.
- ✅ Server Components leem dados direto da camada de serviços, sem API intermediária.
- ⚠️ Acoplamento ao runtime do Next e aos limites do Amplify (ver [ADR 0007](0007-aws-amplify-hosting.md)).
- ⚠️ A disciplina de camadas depende de lint (`eslint-plugin-boundaries` ou `no-restricted-imports`), não da estrutura de pacotes.
- 🔁 Se surgir um serviço separado (worker, MCP dedicado), extrair `src/domain` para pacote é barato, porque ele é puro.

## Alternativas
NestJS + front separado (mais infra e mais tempo); monorepo com pnpm + Turborepo (overhead desnecessário agora); Python/FastAPI (dois ecossistemas).
