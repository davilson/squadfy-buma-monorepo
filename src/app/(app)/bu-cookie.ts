import 'server-only'

export const BU_COOKIE = 'buma_bu'

/** A BU do cookie só vale se estiver entre as permitidas; senão, a primeira permitida. Só filtra a UI. */
export function resolveSelectedBu<T extends { id: string }>(cookieValue: string | undefined, allowed: readonly T[]): T | null {
  return allowed.find((bu) => bu.id === cookieValue) ?? allowed[0] ?? null
}
