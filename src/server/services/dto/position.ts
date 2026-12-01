import 'server-only'
import type { PositionLevel } from '@/domain/registry/positions'
import type { Position } from '@/server/repositories/positions'

export interface PositionDTO {
  id: string
  name: string
  level: PositionLevel
  activeProviders: number
  archived: boolean
  version: number
}

export function toPositionDTO(p: Position, active: ReadonlyMap<string, number>): PositionDTO {
  return {
    id: p.id,
    name: p.name,
    level: p.level,
    activeProviders: active.get(p.id) ?? 0,
    archived: p.archivedAt !== null,
    version: p.version,
  }
}
