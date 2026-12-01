import 'server-only'
import { userProfilesRepo } from '@/server/repositories/user-profiles'

/** Nome curto de quem salvou (revisões, diretor da BU): nome do perfil ou e-mail. */
export async function profileNames(): Promise<Map<string, string>> {
  const profiles = await userProfilesRepo.list()
  return new Map(profiles.map((p) => [p.id as string, p.name ?? p.email]))
}
