# ADR 0002 · MongoDB Atlas + Mongoose com transações

**Status:** Aceito · 30/11/2026

## Contexto
O modelo tem 12+ entidades com relações (BU, pessoa, alocação, proposta, projeto, parcela). Propostas e versões têm estrutura aninhada (componentes → itens), que encaixa bem em documentos. Operações como "proposta ganha" precisam gravar vários documentos de forma atômica.

## Decisão
- **MongoDB Atlas** (replica set) como banco. Transações multi-documento habilitadas.
- **Mongoose** para schemas, índices e hooks; **Zod** para validação nas fronteiras (Server Actions, MCP, importação).
- Modelagem:
  - **Embutir** o que nasce e morre junto e é versionado como um todo: componentes e itens dentro da **versão da proposta**; vigências dentro do histórico de custo da pessoa (ou coleção própria, se crescer).
  - **Referenciar** entidades com ciclo de vida próprio: pessoa, cliente, BU, projeto, parcela, alocação.
- Toda operação multi-coleção usa `session.withTransaction()`.

## Consequências
- ✅ Proposta e versão lidas em um documento; cenários são subdocumentos naturais.
- ✅ Atlas oferece backup, criptografia em repouso e opções de criptografia em campo.
- ⚠️ Sem integridade referencial no banco: os serviços validam referências; testes de integração cobrem isso.
- ⚠️ Agregações do dashboard (rateio, aging, projeção) exigem pipelines e índices bem planejados; avaliar coleções de leitura materializadas (ver [desafios](../ARCHITECTURE_CHALLENGES.md)).
- ⚠️ Transações exigem replica set também em dev e teste (`mongodb-memory-server` em modo replSet).

## Alternativas
PostgreSQL + Prisma/Drizzle (mais natural para dados relacionais e financeiros; descartado por preferência do time); Amazon DocumentDB (compatibilidade parcial); Prisma com MongoDB (suporte limitado).
