import 'server-only'
import { z } from 'zod'
import { MAX_FISCAL_YEAR, MIN_FISCAL_YEAR, MONTH_COUNT } from '@/domain/fiscal/fiscal-year'

/** Schemas Zod compartilhados pelos cadastros (borda das Server Actions — convenção obrigatória). */
export const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'Identificador inválido')

export const fiscalYearSchema = z
  .number('Ano inválido')
  .int('Ano inválido')
  .min(MIN_FISCAL_YEAR, 'Ano inválido')
  .max(MAX_FISCAL_YEAR, 'Ano inválido')

/** Centavos inteiros ≥ 0 (dinheiro nunca em float — ADR-003). Teto: R$ 100 bilhões. */
export const centsSchema = z
  .number('Informe um valor')
  .int('Use no máximo 2 casas decimais')
  .min(0, 'Informe um valor maior ou igual a zero')
  .max(10_000_000_000_000, 'Valor acima do permitido')

export const monthlyCentsSchema = z
  .array(centsSchema)
  .length(MONTH_COUNT, 'A grade precisa de 12 meses')

/** Basis points inteiros. */
export const bpSchema = z.number('Informe um percentual').int('Use no máximo 2 casas decimais')

export const revisionSchema = z.number().int().min(0)
export const versionSchema = z.number().int().min(0)

export const nameSchema = (max = 160) =>
  z.string().trim().min(1, 'Preencha este campo').max(max, `Use no máximo ${max} caracteres`)

export const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres`)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .default(null)
