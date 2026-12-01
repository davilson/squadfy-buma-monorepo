import { afterAll, inject } from 'vitest'

// Valores fictícios: nenhum teste fala com o Google nem usa segredo real.
process.env.MONGODB_URI = inject('mongoUri')
process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret-0123'
process.env.BETTER_AUTH_URL = 'http://localhost:3000'
process.env.GOOGLE_CLIENT_ID = 'test-client-id'
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret'
process.env.ALLOWED_GOOGLE_DOMAIN = 'squadfy.com.br'
process.env.LOG_LEVEL = 'silent'

afterAll(async () => {
  const { closeDb } = await import('@/server/db/connection')
  await closeDb()
})
