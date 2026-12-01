export const ROLES = ['general_director', 'bu_director', 'manager', 'viewer'] as const
export type Role = (typeof ROLES)[number]

/** Perfis que podem ser atribuídos no MVP. Gestor e Leitura ficam só declarados na matriz. */
export const ASSIGNABLE_ROLES = ['general_director', 'bu_director'] as const satisfies readonly Role[]
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number]

export function isAssignableRole(role: Role): role is AssignableRole {
  return (ASSIGNABLE_ROLES as readonly Role[]).includes(role)
}

/** Diretoria geral enxerga todas as BUs; os demais perfis só as BUs atribuídas. */
export function seesAllBusinessUnits(role: Role): boolean {
  return role === 'general_director'
}
