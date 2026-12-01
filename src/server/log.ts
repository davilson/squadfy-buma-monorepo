import 'server-only'
import pino from 'pino'
import { redact } from './redact'

/**
 * Logger com redaction por regex de chave em qualquer profundidade (regra crítica 4).
 * Não usa `redact.paths` do pino: os curingas dele só casam segmentos inteiros
 * ('*.salary*' não pega `salaryCents`).
 */
export function createLogger(destination?: pino.DestinationStream) {
  return pino(
    {
      level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
      base: { app: 'bu-manager' },
      // Sem serializer de err: o redact já converte Error em { name, message, stack } redigido.
      serializers: { err: (e: unknown) => e },
      formatters: { log: (obj) => redact(obj) as Record<string, unknown> },
    },
    destination,
  )
}

export const log = createLogger()
