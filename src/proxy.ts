import { getSessionCookie } from 'better-auth/cookies'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Checagem otimista: sem cookie de sessão → /login. NÃO é autorização: a sessão e o perfil são
 * validados no servidor a cada requisição (getActor). Ver ADR-005 e ADR-009.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  // Tudo menos login, API do Better Auth, assets e arquivos estáticos.
  matcher: ['/((?!login|api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
