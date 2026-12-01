import 'server-only'
import { z } from 'zod'

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().startsWith('mongodb'),
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET precisa de ao menos 32 caracteres'),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  ALLOWED_GOOGLE_DOMAIN: z.string().min(3),
  BOOTSTRAP_ADMIN_EMAIL: z.email().optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
})

export type Env = z.infer<typeof EnvSchema>

let cached: Env | undefined

/** Lê e valida as variáveis na primeira chamada; falha alto se faltar alguma. Nunca loga valores. */
export function getEnv(): Env {
  if (cached) return cached
  const parsed = EnvSchema.safeParse(process.env)
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new Error(`Variáveis de ambiente inválidas ou ausentes: ${fields}`)
  }
  cached = parsed.data
  return cached
}

/** Só para testes. */
export function resetEnvCache(): void {
  cached = undefined
}
