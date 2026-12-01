import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    // 'server-only' lança fora de um bundle RSC; nos testes vira módulo vazio.
    alias: { 'server-only': new URL('./tests/setup/server-only-stub.ts', import.meta.url).pathname },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts', 'tests/permissions/**/*.test.ts'],
          environment: 'node',
          globalSetup: ['tests/setup/global-mongo.ts'],
          setupFiles: ['tests/setup/env.ts'],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
})
