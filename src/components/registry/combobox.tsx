'use client'

import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { Option } from './types'

/** Combobox do catálogo (Command + Popover): buscar pessoa, cargo, item ou cliente. */
export function Combobox({
  id,
  options,
  value,
  onChange,
  placeholder,
  searchPlaceholder = 'Buscar',
  emptyText = 'Nada encontrado.',
  noneLabel,
  invalid,
  describedBy,
  ariaLabel,
  className,
}: {
  id?: string
  options: readonly Option[]
  value: string | null
  onChange: (value: string | null) => void
  placeholder: string
  searchPlaceholder?: string
  emptyText?: string
  /** Quando definido, oferece a opção "nenhum" (valor null). */
  noneLabel?: string
  invalid?: boolean
  describedBy?: string
  /** Nome acessível quando não há <label> ligado pelo id. */
  ariaLabel?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((o) => o.id === value)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          aria-label={ariaLabel}
          className={cn(
            'w-full justify-between font-normal',
            !selected && 'text-muted-foreground',
            className,
          )}
        >
          <span className="truncate">{selected?.name ?? placeholder}</span>
          <ChevronsUpDownIcon className="opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {noneLabel ? (
                <CommandItem
                  value={`__none__ ${noneLabel}`}
                  onSelect={() => {
                    onChange(null)
                    setOpen(false)
                  }}
                >
                  <CheckIcon
                    className={cn(value === null ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  {noneLabel}
                </CommandItem>
              ) : null}
              {options.map((o) => (
                <CommandItem
                  key={o.id}
                  value={`${o.name} ${o.id}`}
                  onSelect={() => {
                    onChange(o.id)
                    setOpen(false)
                  }}
                >
                  <CheckIcon
                    className={cn(value === o.id ? 'opacity-100' : 'opacity-0')}
                    aria-hidden
                  />
                  {o.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
