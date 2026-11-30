# ADR 0006 · Servidor MCP como Route Handler no Next

**Status:** Aceito · 30/11/2026

## Contexto
O MCP (Fase 5) expõe cerca de 25 ferramentas de leitura e escrita. Precisa reaproveitar permissões, auditoria e cálculo da tela.

## Decisão
- Endpoint `POST /api/mcp` com o **SDK oficial `@modelcontextprotocol/sdk`** e transporte **Streamable HTTP em modo sem estado** (sem sessões em memória, compatível com funções serverless).
- Metadados de proteção OAuth (`/.well-known/oauth-protected-resource`) apontando para o Better Auth.
- Cada ferramenta é um adaptador fino: valida a entrada com Zod → monta o `Actor` com origem `agent` → chama o serviço → devolve resultado com contexto (versões, base da margem).
- **Ações críticas** (`approve_proposal`, `reject_proposal`, `set_proposal_status` → ganha, `publish_price_table`, `upsert_person` com salário) não executam: criam um `PendingAction` com resumo do impacto e devolvem `requires_confirmation`. A execução acontece só depois da confirmação do usuário (tela "Aguardando sua confirmação" ou ferramenta `confirm_action` com token de uso único, **a definir**).
- Escritas exigem `idempotencyKey`; rate limit por usuário.
- Tarefas longas (`generate_proposal_deck`, `import_actuals`) devolvem um `jobId` e o status é consultado depois.

## Consequências
- ✅ Zero duplicação de regra; um deploy.
- ⚠️ Sujeito ao limite de tempo das funções SSR do Amplify: nenhuma ferramenta pode depender de execução longa síncrona.
- ⚠️ Sem estado: notificações server → client e streaming longo ficam fora.

## Alternativas
Serviço separado (Lambda/ECS) com o domínio extraído: reavaliar se os limites do Amplify atrapalharem.
