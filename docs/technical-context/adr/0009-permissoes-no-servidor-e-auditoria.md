# ADR 0009 · Permissões aplicadas no servidor + auditoria de toda escrita

**Status:** Aceito · 30/11/2026

## Contexto
Salário individual é o dado mais sensível (LGPD). Agentes de IA não podem ver nada além do que o usuário vê na tela. Toda mudança precisa ser rastreável, com valor antes e depois e origem.

## Decisão
**Autorização** (`src/server/authz`):
- Política declarativa `can(actor, action, resource)` com a matriz de perfis (ver [permissões](../../business-context/features/permissoes-auditoria.md)), escopada por BU.
- **Filtragem por campo** na montagem do DTO: `serializePerson(actor, person)` só inclui `salary*` se o actor puder. Para pessoa compartilhada entre BUs, devolve só o custo rateado da BU do actor.
- Nunca confiar na UI para esconder dado: o dado não sai do servidor.

**Criptografia:** campos de salário e encargos criptografados em repouso, além da criptografia do Atlas. Mecanismo pendente: Queryable Encryption/CSFLE do Atlas ou criptografia na aplicação com chave no AWS KMS.

**Auditoria** (`src/server/audit`):
- Coleção `audit_events` **append-only**: `at`, `actorId`, `origin: 'screen'|'agent'`, `mcpClient?`, `action`, `entity`, `entityId`, `before`, `after`, `requestId`, `idempotencyKey?`.
- Gravada na **mesma transação** da escrita.
- `before/after` de salário: armazenar mascarado ou criptografado, para não criar uma segunda cópia legível.
- Leituras sensíveis (ex.: `get_bu_health` via agente, exportações) também são registradas.

## Consequências
- ✅ Uma única fonte de verdade de permissão para tela e MCP; testável por matriz.
- ⚠️ Toda query nova precisa passar pelo serializador; isso é coberto por testes de permissão e por revisão de código.
