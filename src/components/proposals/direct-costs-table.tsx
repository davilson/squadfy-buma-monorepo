'use client'

import { MoreHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { MoneyInput } from '@/components/registry/money-input'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBRL, type Cents } from '@/domain/money'
import type { DraftDirectCost } from './draft'

/** D7 · Custo direto: descrição, recorrência (mensal × meses da proposta ou único) e valor. */
export function DirectCostDialog({
  open,
  initial,
  durationMonths,
  onApply,
  onClose,
}: {
  open: boolean
  initial: DraftDirectCost | null
  durationMonths: number
  onApply: (c: Omit<DraftDirectCost, 'id'>) => void
  onClose: () => void
}) {
  const [description, setDescription] = useState(initial?.description ?? '')
  const [recurrence, setRecurrence] = useState<DraftDirectCost['recurrence']>(initial?.recurrence ?? 'monthly')
  const [amount, setAmount] = useState<number | null>(initial?.amountCents ?? null)
  const [tried, setTried] = useState(false)
  const errors = { description: description.trim() === '' ? 'Informe a descrição.' : null, amount: amount === null || amount < 0 ? 'Informe o valor.' : null }
  const total = amount === null ? null : recurrence === 'monthly' ? amount * durationMonths : amount
  const apply = () => {
    setTried(true)
    if (errors.description || errors.amount || amount === null) return
    onApply({ description: description.trim(), recurrence, amountCents: amount })
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{initial ? 'Editar custo' : 'Adicionar custo'}</DialogTitle>
          <DialogDescription>Mensal multiplica pelos meses da proposta; único entra uma vez.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Field data-invalid={!!(tried && errors.description) || undefined}>
            <FieldLabel htmlFor="dc-description">Descrição</FieldLabel>
            <Input id="dc-description" placeholder="Servidores AWS" value={description} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!(tried && errors.description) || undefined} aria-describedby="dc-description-help" />
            {tried && errors.description ? <FieldError id="dc-description-help">{errors.description}</FieldError> : null}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="dc-recurrence">Recorrência</FieldLabel>
              <Select value={recurrence} onValueChange={(v) => setRecurrence(v as DraftDirectCost['recurrence'])}>
                <SelectTrigger id="dc-recurrence" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensal</SelectItem>
                  <SelectItem value="one_time">Único</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field data-invalid={!!(tried && errors.amount) || undefined}>
              <FieldLabel htmlFor="dc-amount">Valor (R$)</FieldLabel>
              <MoneyInput id="dc-amount" value={amount} onValueChange={(v) => setAmount(v)} aria-invalid={!!(tried && errors.amount) || undefined} aria-describedby="dc-amount-help" />
              {tried && errors.amount ? (
                <FieldError id="dc-amount-help">{errors.amount}</FieldError>
              ) : total !== null && amount !== null ? (
                <FieldDescription id="dc-amount-help">
                  Total {formatBRL(total as Cents)}
                  {recurrence === 'monthly' ? ` (${formatBRL(amount as Cents)} × ${durationMonths})` : ''}
                </FieldDescription>
              ) : null}
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={apply}>{initial ? 'Aplicar alterações' : 'Adicionar custo'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Tabela "Custos diretos" de um componente. */
export function DirectCostsTable({
  costs,
  durationMonths,
  editable,
  onEdit,
  onRemove,
}: {
  costs: DraftDirectCost[]
  durationMonths: number
  editable: boolean
  onEdit?: (c: DraftDirectCost) => void
  onRemove?: (c: DraftDirectCost) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Descrição</TableHead>
          <TableHead scope="col">Recorrência</TableHead>
          <TableHead scope="col" className="text-right">
            Valor
          </TableHead>
          <TableHead scope="col" className="text-right">
            Total
          </TableHead>
          {editable ? (
            <TableHead scope="col">
              <span className="sr-only">Ações</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {costs.map((c) => (
          <TableRow key={c.id}>
            <TableHead scope="row" className="max-w-[280px] truncate font-semibold" title={c.description}>
              {c.description}
            </TableHead>
            <TableCell>{c.recurrence === 'monthly' ? `Mensal × ${durationMonths}` : 'Único'}</TableCell>
            <TableCell className="text-right tabular-nums">{formatBRL(c.amountCents as Cents)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatBRL((c.recurrence === 'monthly' ? c.amountCents * durationMonths : c.amountCents) as Cents)}</TableCell>
            {editable ? (
              <TableCell>
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Ações de ${c.description}`}>
                          <MoreHorizontalIcon aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Mais ações</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => onEdit?.(c)}>Editar</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onRemove?.(c)}>Remover</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
