# ADR 0004 · Domínio puro + camada de serviços única para tela e MCP

**Status:** Aceito · 30/11/2026

## Contexto
As mesmas operações são acionadas pela UI (Server Components/Actions) e por agentes (ferramentas MCP). Permissão, auditoria e cálculo não podem divergir entre os dois caminhos.

## Decisão
Três camadas com dependência em um único sentido:

```
src/app (UI, Server Actions, Route Handlers)   src/server/mcp (ferramentas)
                    \                               /
                     → src/server/services (casos de uso) →
                          ├─ authz (perfil × recurso × campo)
                          ├─ audit (toda escrita)
                          ├─ repositories (Mongoose)
                          └─ src/domain (funções puras)
```

- `src/domain`: **sem I/O**, sem Next, sem Mongoose. Custo da pessoa, precificação, margem, rateio, cronograma de faturamento, transições de status, validação do realizado.
- `src/server/services`: recebe um `Actor` (usuário + origem `screen|agent` + cliente MCP), checa permissão, abre transação, chama domínio e repositórios, grava auditoria, devolve **DTOs já filtrados** (sem salário quando não permitido).
- UI e MCP **nunca** acessam repositórios ou models diretamente.

## Consequências
- ✅ Paridade tela ↔ agente garantida por construção.
- ✅ Domínio 100% testável por unidade com casos da planilha.
- ⚠️ Um pouco mais de código de cola (DTOs, mapeamentos).
- Regras de import verificadas por lint.
