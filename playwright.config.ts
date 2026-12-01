import { defineConfig, devices } from '@playwright/test'
import { E2E_BASE_URL, E2E_DOMAIN, E2E_MONGO_PORT, E2E_MONGO_URI, E2E_PORT, E2E_SECRET } from './tests/e2e/env'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: E2E_BASE_URL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  // Em ordem: banco efêmero, depois o app apontado para ele. Nada toca o banco de dev.
  webServer: [
    {
      command: 'pnpm tsx tests/e2e/mongo-server.ts',
      port: E2E_MONGO_PORT,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `pnpm next dev --port ${E2E_PORT}`,
      url: `${E2E_BASE_URL}/login`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        NEXT_DIST_DIR: '.next-e2e',
        MONGODB_URI: E2E_MONGO_URI,
        BETTER_AUTH_SECRET: E2E_SECRET,
        BETTER_AUTH_URL: E2E_BASE_URL,
        ALLOWED_GOOGLE_DOMAIN: E2E_DOMAIN,
        GOOGLE_CLIENT_ID: 'e2e-client-id',
        GOOGLE_CLIENT_SECRET: 'e2e-client-secret',
        LOG_LEVEL: 'warn',
      },
    },
  ],
})
