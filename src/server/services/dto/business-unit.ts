import 'server-only'
import type { BusinessUnit } from '@/server/repositories/business-units'

/** BU na tela de cadastro (Cadastros e metas · BUs e metas). */
export interface BusinessUnitAdminDTO {
  id: string
  name: string
  slug: string
  directorProfileId: string | null
  directorName: string | null
  activeProviders: number
  archived: boolean
  version: number
}

export function toBusinessUnitAdminDTO(
  bu: BusinessUnit,
  names: ReadonlyMap<string, string>,
  activeByBu: ReadonlyMap<string, number>,
): BusinessUnitAdminDTO {
  return {
    id: bu.id,
    name: bu.name,
    slug: bu.slug,
    directorProfileId: bu.directorProfileId,
    directorName: bu.directorProfileId ? (names.get(bu.directorProfileId) ?? null) : null,
    activeProviders: activeByBu.get(bu.id) ?? 0,
    archived: bu.archivedAt !== null,
    version: bu.version,
  }
}
