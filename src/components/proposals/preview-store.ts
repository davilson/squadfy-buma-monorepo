'use client'

import { useSyncExternalStore } from 'react'
import type { PricingSummary } from './types'

/**
 * Prévia da Precificação (T6) para os KPIs do cabeçalho (T4): o editor publica o resultado da
 * simulação no servidor; o cabeçalho lê. Store mínimo, sem dependência (mesmo padrão de
 * registry-editing). Nunca guarda custo por pessoa: só o resumo já serializado pelo servidor.
 */
interface PreviewState {
  scenarioId: string | null
  summary: PricingSummary | null
  updating: boolean
  /** Simulação falhou (rede): KPIs mantêm o último valor; salvar continua possível. */
  unavailable?: boolean
}

let state: PreviewState = { scenarioId: null, summary: null, updating: false }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function setPreview(next: Partial<PreviewState>): void {
  state = { ...state, ...next }
  emit()
}

export function clearPreview(): void {
  state = { scenarioId: null, summary: null, updating: false }
  emit()
}

const SERVER: PreviewState = { scenarioId: null, summary: null, updating: false }

export function usePreview(): PreviewState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
    () => SERVER,
  )
}
