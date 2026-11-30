# Troubleshooting

> Antecipado a partir da arquitetura escolhida. Acrescente problemas reais conforme aparecerem.

## Cálculo

| Sintoma | Causa provável | Ação |
|---|---|---|
| Valor difere da planilha por centavos ou R$ 1 | Arredondamento em ponto diferente (linha vs. componente vs. total) | Comparar a cascata passo a passo com o caso de referência; ajustar a política em `domain/money` |
| Margem "errada" segundo o usuário | Comparou markup ou margem s/ contrato com a meta | Conferir a base: a meta usa margem **sobre o valor sem imposto** |
| Proposta aprovada mudou de valor | Recalculou com custo vigente em vez do snapshot | Versões enviadas devem ler **só** o snapshot ([ADR 0008](adr/0008-versionamento-e-congelamento.md)) |
| Σ parcelas ≠ contrato | Resíduo de arredondamento não foi para a última parcela | Ver `domain/billing` |

## Banco (MongoDB Atlas)

| Sintoma | Causa | Ação |
|---|---|---|
| `Transaction numbers are only allowed on a replica set member` | Mongo standalone | Usar replSet (Atlas, Docker com `--replSet`, `MongoMemoryReplSet`) |
| `TransientTransactionError` / `WriteConflict` | Escritas concorrentes no mesmo documento | `withTransaction` já tenta de novo; reduzir o escopo da transação |
| Muitas conexões no Atlas | Conexão nova por invocação serverless | Cache global da conexão Mongoose; `maxPoolSize` baixo |
| Conexão recusada a partir do Amplify | Allowlist de IP no Atlas | Ver [ADR 0007](adr/0007-aws-amplify-hosting.md) (sem IP fixo de saída) |
| Dashboard lento | Agregação sem índice | `explain()`; índices em `(buId, competence)`, `(projectId, dueDate)`, `(personId, from, to)` |

## Auth

| Sintoma | Causa | Ação |
|---|---|---|
| Login Google recusado | E-mail fora do domínio do Workspace ou usuário não convidado | Verificar `ALLOWED_GOOGLE_DOMAIN` e o convite |
| Loop de 2FA | Relógio do dispositivo dessincronizado | Validar a janela TOTP; códigos de recuperação |
| Cliente MCP não autentica | Metadados OAuth, redirect URI ou PKCE | Conferir `/.well-known/oauth-protected-resource` e o registro do cliente |
| Perfil alterado não reflete | Perfil em cache ou no token | Perfil é carregado do banco a cada requisição ([ADR 0005](adr/0005-better-auth-sso-2fa-oauth.md)) |

## Amplify / Next

| Sintoma | Causa | Ação |
|---|---|---|
| 504/timeout em deck, importação ou exportação | Limite de tempo da função SSR | Mover para job assíncrono e consultar status depois |
| Dado antigo depois de salvar | Cache do Next | `revalidatePath`/`revalidateTag` na Server Action |
| Variável de ambiente `undefined` em runtime | Não exposta ao compute SSR do Amplify | Configurar no `amplify.yml` / console para runtime, não só build |
| Bundle do client com código de servidor | Falta `server-only` | Adicionar `import 'server-only'` |

## MCP

| Sintoma | Causa | Ação |
|---|---|---|
| Agente "aprovou" mas nada mudou | Ação crítica ficou pendente | Confirmar em Agentes e auditoria → "Aguardando sua confirmação" |
| Registro duplicado | Retry sem a mesma `idempotencyKey` | Cliente deve reutilizar a chave |
| Agente não vê salário | Comportamento esperado para o perfil | Ver matriz de permissões |

## Importação do realizado

| Sintoma | Ação |
|---|---|
| "Pessoa não cadastrada" | Nome na planilha ≠ cadastro; usar código ou e-mail da pessoa no modelo (D1) |
| "Código de projeto inexistente" | Usar o código do projeto exibido no sistema |
| Importou a competência errada | "Desfazer" no histórico de importações (reversão auditada) |
