'use client'

import type { Route } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/** Seletor "Ano fiscal" (`?ano=`), preservando os demais parâmetros da URL. */
export function FiscalYearSelect({
  years,
  value,
  disabled = false,
}: {
  years: readonly number[]
  value: number
  disabled?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="fiscal-year" className="text-label text-muted-foreground">
        Ano fiscal
      </label>
      <Select
        disabled={disabled}
        value={String(value)}
        onValueChange={(v) => {
          const next = new URLSearchParams(params)
          next.set('ano', v)
          router.replace(`${pathname}?${next.toString()}` as Route)
        }}
      >
        <SelectTrigger
          id="fiscal-year"
          className="w-32"
          aria-describedby={disabled ? 'fiscal-year-locked' : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {years.map((y) => (
            <SelectItem key={y} value={String(y)}>
              {y}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {disabled ? (
        <span id="fiscal-year-locked" className="sr-only">
          Salve ou descarte as alterações para trocar de ano.
        </span>
      ) : null}
    </div>
  )
}
