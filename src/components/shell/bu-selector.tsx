'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export type SelectBuAction = (buId: string) => Promise<{ ok: true } | { ok: false; message: string }>

export function BuSelector({
  businessUnits,
  selectedBuId,
  selectBu,
}: {
  businessUnits: { id: string; name: string }[]
  selectedBuId: string | null
  selectBu: SelectBuAction
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  if (businessUnits.length === 0) {
    return <p className="text-caption text-muted-foreground">Nenhuma BU atribuída ao seu acesso.</p>
  }

  function onChange(id: string) {
    startTransition(async () => {
      const result = await selectBu(id)
      if (!result.ok) toast.error(result.message, { duration: Infinity })
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id="bu-selector-label" className="text-overline text-muted-foreground">
        Unidade de negócio
      </span>
      <Select value={selectedBuId ?? undefined} onValueChange={onChange} disabled={pending}>
        <SelectTrigger aria-labelledby="bu-selector-label" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {businessUnits.map((bu) => (
            <SelectItem key={bu.id} value={bu.id}>
              {bu.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
