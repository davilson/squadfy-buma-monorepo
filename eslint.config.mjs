import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import boundaries from 'eslint-plugin-boundaries'

/**
 * Fronteiras entre camadas — ADR-001 e ADR-004.
 *
 *   app/components → services (+ auth/get-actor, authz/nav) → authz, audit, repositories → db
 *   domain é puro: só importa domain.
 *   UI nunca importa repositories, db nem audit.
 */
const ELEMENTS = [
  { type: 'app', pattern: 'src/app/**', partialMatch: false },
  { type: 'components', pattern: 'src/components/**', partialMatch: false },
  { type: 'lib', pattern: 'src/lib/**', partialMatch: false },
  { type: 'domain', pattern: 'src/domain/**', partialMatch: false },
  { type: 'services', pattern: 'src/server/services/**', partialMatch: false },
  { type: 'auth', pattern: 'src/server/auth/**', partialMatch: false },
  { type: 'authz', pattern: 'src/server/authz/**', partialMatch: false },
  { type: 'audit', pattern: 'src/server/audit/**', partialMatch: false },
  { type: 'repositories', pattern: 'src/server/repositories/**', partialMatch: false },
  { type: 'db', pattern: 'src/server/db/**', partialMatch: false },
  // Os dois últimos pegam arquivos soltos (env/log/request-context e proxy.ts); a ordem importa.
  { type: 'server-core', pattern: 'src/server/**', partialMatch: false },
  { type: 'proxy', pattern: 'src/**', partialMatch: false },
]

const allow = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
})

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': ELEMENTS,
      'import/resolver': { typescript: { alwaysTryTypes: true } },
    },
    rules: {
      'boundaries/dependencies': [
        2,
        {
          default: 'disallow',
          policies: [
            allow('domain', ['domain']),
            allow('lib', ['lib', 'domain']),
            allow('components', ['components', 'lib', 'domain']),
            allow('app', ['app', 'components', 'lib', 'domain', 'services', 'auth', 'authz']),
            allow('proxy', ['lib']),
            allow('services', ['services', 'domain', 'authz', 'audit', 'repositories', 'db', 'auth', 'server-core']),
            allow('auth', ['auth', 'domain', 'services', 'repositories', 'db', 'server-core']),
            allow('authz', ['authz', 'domain', 'auth']),
            allow('audit', ['audit', 'domain', 'repositories', 'db', 'auth', 'server-core']),
            allow('repositories', ['repositories', 'db', 'domain', 'server-core']),
            allow('db', ['db', 'domain', 'server-core']),
            allow('server-core', ['server-core', 'domain']),
          ],
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/server/repositories/*', '@/server/db/*', '@/server/audit/*'],
              message: 'UI e MCP chamam src/server/services (ADR-004).',
            },
          ],
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Dentro do servidor a regra acima não se aplica; a fronteira é feita por boundaries.
    files: ['src/server/**/*.ts', 'scripts/**/*.ts', 'tests/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // Domínio é puro: sem Node, Next, Mongoose ou I/O.
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['next', 'next/*', 'mongoose', 'mongodb', 'node:*', 'fs', 'path', 'react'], message: 'src/domain é puro (ADR-004).' },
          ],
        },
      ],
    },
  },
  {
    // Fixtures do Playwright usam um parâmetro chamado `use`, que não é hook do React.
    files: ['tests/e2e/**/*.ts'],
    rules: { 'react-hooks/rules-of-hooks': 'off' },
  },
  globalIgnores(['.claude/**', 'docs/**', '.next/**', '.next-e2e/**', 'out/**', 'build/**', 'next-env.d.ts', 'src/components/ui/**', 'playwright-report/**', 'test-results/**']),
])
