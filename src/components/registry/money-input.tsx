'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { formatAmount, parseBRL, type Cents } from '@/domain/money'
import { cn } from '@/lib/utils'

/**
 * Entrada de valor em R$ (pt-BR). Aceita o que o usuário digita/cola e devolve centavos
 * inteiros (ou null) via `onValueChange`; formata ao sair do campo.
 */
export function MoneyInput({
  value,
  onValueChange,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number | null
  onValueChange: (value: number | null, text: string) => void
}) {
  const [text, setText] = useState(value === null ? '' : formatAmount(value as Cents))
  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
      >
        R$
      </span>
      <Input
        {...props}
        inputMode="decimal"
        autoComplete="off"
        className="pl-9 text-right tabular-nums"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onValueChange(parseBRL(e.target.value), e.target.value)
        }}
        onBlur={(e) => {
          const parsed = parseBRL(text)
          if (parsed !== null) setText(formatAmount(parsed))
          props.onBlur?.(e)
        }}
      />
    </div>
  )
}
