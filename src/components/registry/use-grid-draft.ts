'use client'

import { useCallback, useMemo, useState } from 'react'
import { monthLabel, MONTH_COUNT } from '@/domain/fiscal/fiscal-year'
import { formatAmount, parseBRL, type Cents } from '@/domain/money'

/** Linha editável de uma MonthlyGrid: 12 valores em centavos (`null` = célula vazia). */
export interface DraftRow {
  id: string
  label: string
  values: readonly (number | null)[]
}

export interface CellError {
  rowId: string
  month: number
  message: string
}

const toText = (v: number | null) => (v === null ? '' : formatAmount(v as Cents))

function cellError(text: string, label: string, month: number, year: number): string | null {
  const where = `${label} · ${monthLabel(month as 0, year)}`
  if (text.trim() === '') return `${where}: informe um valor maior ou igual a zero.`
  const value = parseBRL(text)
  if (value === null) return `${where}: use um número como 8.400,00.`
  if (value < 0) return `${where}: informe um valor maior ou igual a zero.`
  return null
}

/**
 * Rascunho da grade em modo edição (texto por célula). Parse e validação usam o domínio
 * (`parseBRL`), nunca uma regra paralela. Valores só saem daqui como centavos inteiros.
 */
export function useGridDraft(
  rows: readonly DraftRow[],
  year: number,
  opts: { allowEmptyRows?: boolean } = {},
) {
  const initial = useMemo(
    () => Object.fromEntries(rows.map((r) => [r.id, r.values.map(toText)])),
    [rows],
  )
  const [cells, setCells] = useState<Record<string, string[]>>(initial)
  const [pasteIgnored, setPasteIgnored] = useState(0)

  const reset = useCallback(() => {
    setCells(initial)
    setPasteIgnored(0)
  }, [initial])

  const set = useCallback((rowId: string, month: number, text: string) => {
    setCells((prev) => {
      const row = [...(prev[rowId] ?? [])]
      row[month] = text
      return { ...prev, [rowId]: row }
    })
  }, [])

  /** "Preencher até dezembro": copia o texto do mês para os seguintes. */
  const fillToEnd = useCallback((rowId: string, month: number) => {
    setCells((prev) => {
      const row = [...(prev[rowId] ?? [])]
      const value = row[month] ?? ''
      for (let m = month + 1; m < MONTH_COUNT; m += 1) row[m] = value
      return { ...prev, [rowId]: row }
    })
  }, [])

  /**
   * Colar do Google Sheets (tab entre colunas, quebra entre linhas) a partir da célula.
   * Devolve quantos valores caíram além de dezembro (ignorados).
   */
  const paste = useCallback(
    (rowIndex: number, month: number, text: string): number => {
      const lines = text.replace(/\r/g, '').replace(/\n$/, '').split('\n')
      let ignored = 0
      setCells((prev) => {
        const next = { ...prev }
        lines.forEach((line, i) => {
          const row = rows[rowIndex + i]
          if (!row) {
            ignored += line.split('\t').length
            return
          }
          const values = [...(next[row.id] ?? [])]
          line.split('\t').forEach((v, j) => {
            const m = month + j
            if (m < MONTH_COUNT) values[m] = v.trim()
            else ignored += 1
          })
          next[row.id] = values
        })
        return next
      })
      setPasteIgnored(ignored)
      return ignored
    },
    [rows],
  )

  const state = useMemo(() => {
    const errors: CellError[] = []
    const changed = new Set<string>()
    const parsed: Record<string, (number | null)[]> = {}
    for (const row of rows) {
      const texts = cells[row.id] ?? []
      parsed[row.id] = texts.map((t) => parseBRL(t))
      const emptyRow = opts.allowEmptyRows === true && texts.every((t) => t.trim() === '')
      texts.forEach((text, m) => {
        if (text !== (initial[row.id]?.[m] ?? '')) changed.add(`${row.id}:${m}`)
        const message = emptyRow ? null : cellError(text, row.label, m, year)
        if (message) errors.push({ rowId: row.id, month: m, message })
      })
    }
    return { errors, changed, parsed }
  }, [cells, initial, rows, year, opts.allowEmptyRows])

  return {
    cells,
    set,
    fillToEnd,
    paste,
    reset,
    errors: state.errors,
    /** Valores colados além de dezembro na última colagem (aviso na GridActionBar). */
    pasteIgnored,
    changedCount: state.changed.size,
    isChanged: (rowId: string, month: number) => state.changed.has(`${rowId}:${month}`),
    errorOf: (rowId: string, month: number) =>
      state.errors.find((e) => e.rowId === rowId && e.month === month)?.message ?? null,
    /** Valores em centavos de uma linha; `null` em célula inválida. */
    valuesOf: (rowId: string) => state.parsed[rowId] ?? [],
    /** Linhas totalmente vazias (sem valor em nenhum mês). */
    isEmptyRow: (rowId: string) => (cells[rowId] ?? []).every((t) => t.trim() === ''),
    /** Todas as linhas válidas como centavos (só chamar sem erros). */
    toCents: (): Record<string, number[]> =>
      Object.fromEntries(Object.entries(state.parsed).map(([id, v]) => [id, v.map((x) => x ?? 0)])),
    isDirty: state.changed.size > 0,
  }
}

export type GridDraft = ReturnType<typeof useGridDraft>
