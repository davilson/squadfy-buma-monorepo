import 'server-only'
import { isValidObjectId, Types } from 'mongoose'
import { DomainError } from '@/domain/shared/errors'

export function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 11000
}

/** Id inválido vira not_found (não revela formato interno nem existência). */
export function toObjectId(id: string): Types.ObjectId {
  if (!isValidObjectId(id)) throw new DomainError('not_found', 'invalid id')
  return new Types.ObjectId(id)
}
