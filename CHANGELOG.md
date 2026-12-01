# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

### Adicionado

Épico 001: fundação da plataforma (primeiro código do projeto).

**Produto**

- Login com Google Workspace restrito ao domínio da Squadfy e **só por convite**: quem não foi convidado vê "Seu acesso ainda não foi liberado. Peça um convite à Diretoria geral." Sem 2FA no app (a verificação em duas etapas fica no Google Workspace).
- No primeiro login, o convite vira usuário ativo automaticamente.
- Shell da aplicação: sidebar com os módulos permitidos ao perfil, seletor de BU e menu do usuário (sair), em tema escuro.
- Tela **Usuários e acessos** (só Diretoria geral): listar, convidar, alterar perfil e BUs, desativar e reativar usuários. Perfis atribuíveis: Diretoria geral e Diretor da BU.
- Desativar um usuário encerra as sessões dele na hora. Ninguém desativa a si mesmo, e o sistema sempre mantém ao menos uma Diretoria geral ativa.
- Tela **Auditoria** (em Agentes): histórico de todas as alterações, com filtro Todas/Tela/Agente e por período, paginado. A Diretoria geral vê tudo; o Diretor da BU vê os eventos das suas BUs e os próprios.
- Mensagens de erro em pt-BR, inclusive para edição concorrente (outra pessoa alterou o registro) e acesso negado.

**Técnico**

- Scaffold Next.js 16 (App Router, React 19, TypeScript `strict`) com pnpm, Tailwind CSS 4 e shadcn/ui.
- Camadas `src/app`, `src/domain` (puro) e `src/server/*` com fronteiras verificadas por `eslint-plugin-boundaries` e `import 'server-only'`.
- `src/proxy.ts` (substituto do middleware no Next 16): redireciona para `/login` sem cookie de sessão; a autorização real fica no servidor.
- Mongoose com conexão em cache, helper `withTransaction` e plugin base (`version` para controle otimista, `archivedAt` em vez de delete, `strict: 'throw'`).
- Better Auth com adapter MongoDB, gate de convite e `getActor()` que lê perfil e BUs do banco a cada requisição.
- Coleções `user_profiles`, `business_units` (mínima, só leitura), `audit_events` (append-only, escopo por `buIds`, redaction de campos sensíveis) e `access_locks` (documento-guarda contra write skew na regra da Diretoria geral).
- Matriz de permissões completa (perfil × ação, escopada por BU) com `can()`/`assert`.
- `DomainError` tipado com mapeamento para mensagens pt-BR; logger pino com redaction; `requestId` por requisição; variáveis de ambiente validadas com Zod.
- Mongo local em replica set via `docker-compose.yml` e scripts `pnpm dev`, `db:up`, `db:down`, `db:reset`, `db:seed` (BU Heineken + convite da primeira Diretoria geral) e `db:indexes`.
- Testes: Vitest (domínio, integração com `mongodb-memory-server` em replSet, matriz de permissões) e Playwright (E2E com Mongo em memória e `next dev` isolado). `pnpm verify` = lint + typecheck + testes.
- `.env.example`, `.nvmrc` (Node 22), `README.md` e `CHANGELOG.md`.
