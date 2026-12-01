import 'server-only'
import { formatCnpj } from '@/domain/registry/cnpj'
import type { Client, ClientContact } from '@/server/repositories/clients'

export interface ClientDTO {
  id: string
  name: string
  legalName: string
  /** Formatado: 12.345.678/0001-90 */
  cnpj: string
  contacts: ClientContact[]
  archived: boolean
  version: number
}

export const toClientDTO = (c: Client): ClientDTO => ({
  id: c.id,
  name: c.name,
  legalName: c.legalName,
  cnpj: formatCnpj(c.cnpj),
  contacts: c.contacts.map((x) => ({ ...x })),
  archived: c.archivedAt !== null,
  version: c.version,
})
