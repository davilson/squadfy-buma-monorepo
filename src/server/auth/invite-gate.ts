import 'server-only'
import { assertEmailInDomain } from '@/domain/access/email'
import { canSignIn } from '@/domain/access/profile'
import { DomainError } from '@/domain/shared/errors'
import { getEnv } from '@/server/env'
import { userProfilesRepo } from '@/server/repositories/user-profiles'

/**
 * Gate do hook `user.create.before` do Better Auth (regras 1 e 2 do épico).
 * Conta nova só nasce para e-mail verificado do domínio permitido e com convite válido.
 */
export async function assertMayCreateAuthUser(user: {
  email: string
  emailVerified: boolean
}): Promise<void> {
  const email = assertEmailInDomain(user.email, getEnv().ALLOWED_GOOGLE_DOMAIN)
  if (!user.emailVerified) throw new DomainError('email_domain_not_allowed', 'email not verified')
  const profile = await userProfilesRepo.findByEmail(email)
  if (!profile) throw new DomainError('not_invited', 'no profile for email')
  if (!canSignIn(profile)) throw new DomainError('profile_deactivated', 'profile deactivated')
}
