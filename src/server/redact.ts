import 'server-only'

/** Chaves cujo valor nunca sai do servidor: nem em audit_events nem em log (regra crítica 4). */
const SENSITIVE_KEY =
  /salary|contract|benefit|costterm|encargo|authorization|cookie|token|secret|password/i

export const REDACTED = '[redacted]'

/**
 * Copia profunda trocando valores de chaves sensíveis por marcador. Casa por regex em QUALQUER
 * profundidade (os curingas do pino/fast-redact não fazem isso). Date/ObjectId viram string;
 * Error vira { name, message, stack } + props próprias, também redigidas.
 */
export function redact(value: unknown, depth = 0): unknown {
  if (depth > 8) return REDACTED
  if (value === null || value === undefined) return value ?? null
  if (value instanceof Date) return value.toISOString()
  if (value instanceof Error) {
    const own = redact(Object.fromEntries(Object.entries(value)), depth + 1) as Record<
      string,
      unknown
    >
    return { name: value.name, message: value.message, stack: value.stack, ...own }
  }
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1))
  if (typeof value === 'object') {
    if (typeof (value as { toHexString?: unknown }).toHexString === 'function') {
      return (value as { toHexString: () => string }).toHexString()
    }
    const out: Record<string, unknown> = {}
    for (const [key, v] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY.test(key) ? REDACTED : redact(v, depth + 1)
    }
    return out
  }
  return value
}
