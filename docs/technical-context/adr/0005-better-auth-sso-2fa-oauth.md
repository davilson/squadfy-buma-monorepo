# ADR 0005 · Better Auth: Google SSO e OAuth 2.1 para MCP

**Status:** Aceito · 30/11/2026 · **Emendado em 30/11/2026** (2FA removido; ver [Emenda](#emenda-30112026--sem-2fa-no-app))

## Contexto
Requisitos: login só com Google Workspace da Squadfy, 2FA obrigatório, acesso por convite, e o servidor MCP precisa ser um **resource server OAuth 2.1** em que o agente age como o usuário (sem chave compartilhada). Sessões de agentes listáveis e revogáveis.

## Decisão
**Better Auth** embutido no Next (`/api/auth/[...all]`), com:
- Provider social Google restrito ao domínio do Workspace (parâmetro `hd` + validação do e-mail no callback) e bloqueio de quem não foi convidado.
- ~~Plugin de **2FA (TOTP)** obrigatório para todos os perfis.~~ **Removido pela emenda de 30/11/2026.**
- Plugin de **OAuth provider / MCP** para emitir tokens aos clientes MCP (registro dinâmico de cliente, PKCE). Verificar na versão adotada qual plugin cobre a spec de autorização MCP vigente.
- Adapter **MongoDB** (mesmo cluster Atlas, coleções próprias).
- Perfil (Diretoria geral, Diretor da BU, Gestor, Leitura) e BUs do usuário em coleção do domínio, **não** nos claims do token. O servidor carrega a cada requisição para que a revogação de perfil seja imediata.

## Consequências
- ✅ Sem custo por usuário; dados de sessão no próprio banco; revogação de sessões MCP na tela "Agentes e auditoria".
- ⚠️ Biblioteca jovem: fixar versão e cobrir login e fluxo OAuth com testes E2E.
- ⚠️ Escopos Google adicionais (Slides/Drive) dependem da decisão pendente sobre a integração do deck.

## Alternativas
Auth.js (2FA e OAuth provider à parte); Amazon Cognito (gerenciado, mas integra pior com o Next e com o fluxo MCP); Clerk/Auth0 (SaaS, custo e dados fora).

## Emenda 30/11/2026 · Sem 2FA no app

**Decisão do Tech Lead (planejamento do `epic-001-fundacao-plataforma`):** o app **não** implementa 2FA. O login é só Google Workspace (domínio restrito + convite).

**Motivo declarado:** não há necessidade percebida; o time não quer fluxo de código adicional no login.

**Alternativas consideradas e descartadas:** TOTP no app (app autenticador, sem e-mail/SMS); 2FA delegado ao Google Workspace (verificação em duas etapas obrigatória no admin do Workspace).

**Risco aceito:** o sistema guarda salário individual (LGPD). A proteção do login passa a depender só da conta Google do usuário. Se a política de 2-Step Verification do Workspace da Squadfy for ativada no futuro, ela cobre o app sem mudança de código — recomendado.
