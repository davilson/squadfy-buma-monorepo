import 'server-only'
import type { PositionLevel } from '@/domain/registry/positions'
import type { RevisionMetaDTO } from './revision'

export interface ReferenceRowDTO {
  positionId: string
  name: string
  level: PositionLevel
  archived: boolean
  /** Preço mensal (centavos) nos 12 meses; null = cargo sem linha nesta revisão. */
  monthly: number[] | null
}

export interface ReferenceTableDTO {
  fiscalYear: number
  meta: RevisionMetaDTO | null
  rows: ReferenceRowDTO[]
  /** Anos com tabela. */
  years: number[]
  /** Há cargo ativo cadastrado? (vazio "Nenhum cargo cadastrado"). */
  hasPositions: boolean
  /** Esta tabela veio de uma cópia (callout info). */
  copiedFrom: { year: number; adjustBp: number | null } | null
  canEdit: boolean
}

/** Payload de uma revisão para o histórico: linhas já com o rótulo do cargo. */
export interface ReferenceRevisionPayloadDTO {
  lines: { positionId: string; label: string; monthly: number[] }[]
}
