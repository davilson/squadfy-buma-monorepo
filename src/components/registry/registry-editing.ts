'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * "Há uma grade em edição nesta tela?" — lido pelo cabeçalho (seletor de ano) para não trocar
 * de ano e perder o rascunho (design-spec A14). Store mínimo, sem dependência.
 */
let editing = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function useRegistryEditing(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => editing > 0,
    () => false,
  )
}

/** Marca a tela como "em edição" enquanto `active` for true. */
export function useMarkEditing(active: boolean): void {
  useEffect(() => {
    if (!active) return
    editing += 1
    emit()
    return () => {
      editing -= 1
      emit()
    }
  }, [active])
}
