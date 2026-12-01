/** Níveis de cargo (Júnior, Pleno, Sênior). Código em inglês; rótulo pt-BR em lib/labels. */
export const POSITION_LEVELS = ['junior', 'mid', 'senior'] as const
export type PositionLevel = (typeof POSITION_LEVELS)[number]

/** Chave de unicidade de cargo + nível: nome sem acento, minúsculo e com espaços normalizados. */
export function positionKey(name: string, level: PositionLevel): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
  return `${normalized}|${level}`
}
