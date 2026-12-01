import 'server-only'
import { betterAuth, type BetterAuthOptions } from 'better-auth'
import { mongodbAdapter } from 'better-auth/adapters/mongodb'
import { APIError } from 'better-auth/api'
import { nextCookies } from 'better-auth/next-js'
import { isDomainError } from '@/domain/shared/errors'
import { getMongoClient } from '@/server/db/connection'
import { getEnv } from '@/server/env'
import { log } from '@/server/log'
import { resolveRequestId } from '@/server/request-context'
import { handleSessionCreate } from '@/server/services/access'
import { assertMayCreateAuthUser } from './invite-gate'

/** Converte recusa de domínio em erro do Better Auth; o `code` vai para /login?error=<code>. */
function reject(error: unknown): never {
  if (isDomainError(error)) {
    log.warn({ code: error.code }, 'sign-in refused')
    throw new APIError('FORBIDDEN', { message: error.code, code: error.code })
  }
  log.error({ err: error }, 'auth hook failed')
  throw new APIError('INTERNAL_SERVER_ERROR', { message: 'internal_error', code: 'internal_error' })
}

export function buildAuthOptions(): BetterAuthOptions {
  const env = getEnv()
  const client = getMongoClient()
  return {
    appName: 'BU Manager',
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(client.db(), { client }),
    telemetry: { enabled: false },
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        // Sugere a conta do Workspace no seletor; a garantia real é o invite-gate no servidor.
        hd: env.ALLOWED_GOOGLE_DOMAIN,
        prompt: 'select_account',
      },
    },
    account: {
      accountLinking: { enabled: false },
    },
    session: {
      // Sem cache de sessão em cookie: perfil e revogação valem na próxima requisição (ADR-005).
      cookieCache: { enabled: false },
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    advanced: {
      useSecureCookies: env.BETTER_AUTH_URL.startsWith('https://'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            try {
              await assertMayCreateAuthUser({
                email: user.email,
                emailVerified: user.emailVerified,
              })
            } catch (error) {
              reject(error)
            }
          },
        },
      },
      session: {
        create: {
          before: async (session, ctx) => {
            try {
              const user = await ctx?.context.internalAdapter.findUserById(session.userId)
              if (!user) throw new Error('session without user')
              await handleSessionCreate({
                authUserId: user.id,
                email: user.email,
                name: user.name ?? null,
                requestId: resolveRequestId(ctx?.request?.headers.get('x-request-id')),
              })
            } catch (error) {
              reject(error)
            }
          },
        },
      },
    },
    plugins: [nextCookies()],
  }
}

type Auth = ReturnType<typeof betterAuth>
const globalForAuth = globalThis as typeof globalThis & { __bumaAuth?: Auth }

/** Instância criada sob demanda (não lê env no import, o que quebraria o build sem .env). */
export function getAuth(): Auth {
  globalForAuth.__bumaAuth ??= betterAuth(buildAuthOptions())
  return globalForAuth.__bumaAuth
}
