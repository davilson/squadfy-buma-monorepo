# Brainstorm · epic-001-fundacao-plataforma

> 30/11/2026 · Strategy Mode · Perfil: Tech Lead

## Escopo decidido com o Tech Lead

| Decisão | Escolha |
|---|---|
| Telas | Login (Google) + shell (sidebar + seletor de BU) + Usuários e acessos + Auditoria |
| 2FA | **Não implementar** — ADR 0005 emendada; risco LGPD aceito |
| Gerenciador de pacotes | pnpm |
| Deploy (Amplify) | Fora — épico posterior |
| CI (GitHub Actions) | Fora — testes rodam localmente por enquanto |
| Primitivas de dinheiro (`src/domain/money`) | Fora — vão para o épico de cadastros |

## Alternativas avaliadas

### 1. Autorização
| Opção | Prós | Contras |
|---|---|---|
| **A. Matriz declarativa própria `can(actor, action, resource)`** ✅ | Exatamente o que a ADR 0009 descreve; testável como tabela; sem dependência | Código próprio para manter |
| B. CASL | Biblioteca madura, regras por campo | Abstração extra para 4 perfis; escopo por BU fica verboso |
| C. Plugin de access control do Better Auth | Integrado à auth | Perfis no domínio de auth contradizem a ADR 0005 (perfil fica em coleção do domínio) |

### 2. Acesso só por convite
| Opção | Prós | Contras |
|---|---|---|
| **A. Perfil pré-criado como `invited` + hook `databaseHooks.user.create.before` do Better Auth que recusa e-mail fora do domínio ou sem convite** ✅ | Ninguém sem convite ganha conta; um único ponto de verdade (`user_profiles`) | Depende da API de hooks da versão fixada do Better Auth |
| B. Deixar criar conta e bloquear no middleware | Simples | Cria lixo na coleção de usuários; bloqueio depende de não esquecer nenhuma rota |
| C. Coleção separada `invitations` | Histórico de convites isolado | Duas fontes para o mesmo estado; o perfil já carrega `status` |

### 3. Gravação da auditoria
| Opção | Prós | Contras |
|---|---|---|
| **A. `audit.record(actor, …, { session })` explícito no serviço** ✅ | Tem `actor`, origem e `before/after` de domínio; mesma transação | Depende de disciplina — coberto por teste de integração por serviço |
| B. Middleware/hooks do Mongoose | Automático | Não conhece `actor` nem origem; `before` exige leitura extra; não cobre `updateMany` |
| C. Change streams | Desacoplado | Fora da transação (viola ADR 0009) |

### 4. Fronteiras entre camadas
| Opção | Prós | Contras |
|---|---|---|
| **A. `eslint-plugin-boundaries`** ✅ | Declara elementos (`domain`, `services`, …) e matriz de permissões igual ao CODEBASE_GUIDE | Mais uma dependência |
| B. `no-restricted-imports` | Nativo | Padrões de caminho por pasta ficam frágeis |

### 5. Logger
**pino** com `redact` (`*.salary*`, `*.benefits*`, `*.costTerms`, `*.email` em produção). Alternativa: `console` com wrapper — sem redaction confiável.

### 6. E2E sem 2FA e sem CI
Playwright local. Sessão de teste criada por fixture que usa a API interna do Better Auth apenas com `NODE_ENV=test` (não dá para automatizar o consent do Google). Alternativa descartada: mock do provedor OAuth — mais frágil e testa menos.

## Riscos
- **Sem 2FA** com salário no banco (LGPD). Mitigação recomendada fora do código: ativar 2-Step Verification no Workspace.
- **Sem CI**: regras de fronteira e testes de permissão só valem se rodarem localmente. Checklist do PR passa a exigir `pnpm verify`.
- **Better Auth jovem**: fixar versão exata; isolar config em `src/server/auth`.
- **Criptografia de salário** (ADR pendente) precisa estar decidida antes do épico de cadastros gravar salário real.
