import 'server-only'
import type { CostItemType } from '@/domain/registry/cost-items'
import type { RevisionMetaDTO } from './revision'

export interface CostItemRowDTO {
  id: string
  name: string
  type: CostItemType
  vendor: string | null
  notes: string | null
  archived: boolean
  version: number
  /** Preço por pessoa nos 12 meses do ano; null = sem preço no ano. */
  monthly: number[] | null
  meta: RevisionMetaDTO | null
}

export interface CostItemsViewDTO {
  fiscalYear: number
  items: CostItemRowDTO[]
  /** Anos com algum preço cadastrado. */
  years: number[]
  canEdit: boolean
}
