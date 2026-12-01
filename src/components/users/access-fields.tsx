'use client'

import { ASSIGNABLE_ROLES, type AssignableRole } from '@/domain/access/roles'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ROLE_LABELS } from '@/lib/labels'
import type { BuOption } from './types'

/** Perfil + BUs, compartilhado por convite e edição. Diretoria geral vê todas as BUs (sem seleção). */
export function AccessFields({
  role,
  onRoleChange,
  buIds,
  onBuIdsChange,
  businessUnits,
  errors,
}: {
  role: AssignableRole
  onRoleChange: (role: AssignableRole) => void
  buIds: string[]
  onBuIdsChange: (ids: string[]) => void
  businessUnits: BuOption[]
  errors: Record<string, string>
}) {
  return (
    <>
      <Field data-invalid={!!errors.role || undefined}>
        <FieldLabel htmlFor="access-role">Perfil</FieldLabel>
        <Select value={role} onValueChange={(v) => onRoleChange(v as AssignableRole)}>
          <SelectTrigger id="access-role" className="w-full" aria-invalid={!!errors.role || undefined} aria-describedby={errors.role ? 'access-role-error' : undefined}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ASSIGNABLE_ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_LABELS[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.role ? <FieldError id="access-role-error">{errors.role}</FieldError> : null}
      </Field>

      {role === 'bu_director' ? (
        <FieldSet data-invalid={!!errors.buIds || undefined}>
          <FieldLegend variant="label">BUs com acesso</FieldLegend>
          {businessUnits.length === 0 ? (
            <p className="text-muted-foreground">Nenhuma BU cadastrada ainda.</p>
          ) : (
            businessUnits.map((bu) => {
              const id = `bu-${bu.id}`
              const checked = buIds.includes(bu.id)
              return (
                <Field key={bu.id} orientation="horizontal">
                  <Checkbox
                    id={id}
                    checked={checked}
                    onCheckedChange={(v) => onBuIdsChange(v ? [...buIds, bu.id] : buIds.filter((b) => b !== bu.id))}
                  />
                  <FieldLabel htmlFor={id} className="font-normal">
                    {bu.name}
                  </FieldLabel>
                </Field>
              )
            })
          )}
          {errors.buIds ? <FieldError>{errors.buIds}</FieldError> : null}
        </FieldSet>
      ) : (
        <p className="text-caption text-muted-foreground">A Diretoria geral enxerga todas as BUs.</p>
      )}
    </>
  )
}

/** Mapeia erros do servidor para os campos do formulário. */
export function fieldErrorsFrom(result: { code: string; message: string; fieldErrors?: Record<string, string> }): Record<string, string> {
  if (result.fieldErrors) {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(result.fieldErrors)) out[k.split('.')[0] ?? k] = v
    return out
  }
  if (result.code === 'bu_required' || result.code === 'unknown_business_unit') return { buIds: result.message }
  if (result.code === 'email_domain_not_allowed' || result.code === 'already_invited') return { email: result.message }
  return {}
}
