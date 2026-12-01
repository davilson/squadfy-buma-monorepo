import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import type { ActionResponse } from './types'

/**
 * Aplica no formulário os erros devolvidos pelo servidor (Zod na borda). Devolve true quando
 * algum erro caiu num campo; senão o chamador mostra o toast com a mensagem geral.
 */
export function applyServerErrors<T extends FieldValues>(
  result: Extract<ActionResponse, { ok: false }>,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
  byCode: Partial<Record<string, Path<T>>> = {},
): boolean {
  let applied = false
  for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
    const field = fields.find((f) => f === key)
    if (field) {
      setError(field, { message })
      applied = true
    }
  }
  const codeField = byCode[result.code]
  if (codeField) {
    setError(codeField, { message: result.message })
    applied = true
  }
  return applied
}
