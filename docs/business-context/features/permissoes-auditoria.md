# Permissões, segurança e auditoria

**Fase:** 1 · Fundação (transversal) · **Telas:** Login, Usuários e acessos, Agentes e auditoria

## Propósito

Proteger o dado mais sensível do sistema, o **salário individual**, e tornar toda mudança rastreável, venha da tela ou de um agente.

## Perfis

| Permissão | Diretoria geral | Diretor da BU | Gestor (futuro) | Leitura (futuro) |
|---|---|---|---|---|
| Ver dashboard e indicadores | Sim | Sim | Sim | Sim |
| Ver salário individual | Sim | Só da própria BU | Não | Não |
| Criar e editar propostas | Sim | Sim | Só atribuídas | Não |
| Aprovar propostas | Não* | Só da própria BU | Não | Não |
| Marcar ganha ou perdida | Sim | Sim | Não | Não |
| Registrar NF e recebimentos | Sim | Sim | Não | Não |
| Editar tabela de preço e metas | Sim | Não | Não | Não |
| Conectar agentes via MCP | Sim | Sim | Sim | Não |

\* A menos que também seja diretor da BU. Gestor e Leitura ficam fora do MVP.

## Segurança
- Login com Google Workspace (SSO). **Sem 2FA no app** (decisão de 30/11/2026, [emenda da ADR 0005](../../technical-context/adr/0005-better-auth-sso-2fa-oauth.md#emenda-30112026--sem-2fa-no-app)); recomendado ativar a verificação em duas etapas no Workspace. Acesso só por convite da Diretoria geral.
- Salários e encargos **criptografados em repouso**.
- Pessoa compartilhada entre BUs: diretor vê o custo rateado, não o salário completo (D9).
- Backup diário; trilha de exportações de dados.
- Mesmas regras na tela e no MCP, aplicadas no servidor.

## Auditoria
- Registra quem, quando, o quê, valor antes e depois, e a origem (Tela ou Agente · cliente).
- Filtros: Todas, Tela, Agente; exportação.
- Nada financeiro é apagado; apenas arquivado ou versionado.

## Referência regulatória
LGPD: salário é dado pessoal. Acesso mínimo, finalidade clara e registro de exportações. Ver [Tendências](../INDUSTRY_TRENDS.md).
