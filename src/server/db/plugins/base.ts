import 'server-only'
import type { Schema } from 'mongoose'

/**
 * Convenções de toda coleção do domínio:
 * - createdAt/updatedAt em UTC (Date do Mongo já é UTC);
 * - `version` para controle otimista, incrementado pelos repositórios em cada update;
 * - `archivedAt` em vez de delete (ADR-008).
 * O `__v` do Mongoose é desligado para não confundir com `version`.
 */
export function basePlugin(schema: Schema): void {
  schema.add({
    version: { type: Number, required: true, default: 0, min: 0 },
    archivedAt: { type: Date, default: null },
  })
  schema.set('timestamps', true)
  schema.set('versionKey', false)
  schema.set('strict', 'throw')
}

/** Bloqueia delete em coleções que nunca podem perder registro. */
export function noDeletePlugin(schema: Schema, opts: { collection: string }): void {
  const block = () => {
    throw new Error(`Delete is not allowed on ${opts.collection}`)
  }
  for (const op of ['deleteOne', 'deleteMany', 'findOneAndDelete'] as const) {
    schema.pre(op, block)
  }
}
