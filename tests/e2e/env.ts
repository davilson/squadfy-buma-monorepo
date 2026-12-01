/** Configuração isolada do E2E: banco efêmero, porta própria, segredo fictício. */
export const E2E_PORT = 3100
export const E2E_MONGO_PORT = 27118
export const E2E_DB = 'buma-e2e'
export const E2E_MONGO_URI = `mongodb://127.0.0.1:${E2E_MONGO_PORT}/${E2E_DB}?replicaSet=rs-e2e&directConnection=true`
export const E2E_SECRET = 'e2e-secret-e2e-secret-e2e-secret-0123456'
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`
export const E2E_DOMAIN = 'squadfy.com.br'
