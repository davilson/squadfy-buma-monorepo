'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { notifyError } from '@/components/feedback/notify'
import { callAction } from '@/components/registry/call-action'
import { ProposalHeaderForm, type HeaderFormProps } from './proposal-header-form'
import type { ActionResponse, HeaderValues } from './types'

/** T3 · Nova proposta: cria e leva para a Precificação (design.md). */
export function NewProposalForm({
  create,
  ...rest
}: Omit<HeaderFormProps, 'mode' | 'onSubmit' | 'submitLabel' | 'pendingLabel' | 'onCancel'> & {
  create: (input: HeaderValues & { buId: string }) => Promise<ActionResponse<{ id: string }>>
}) {
  const router = useRouter()
  return (
    <ProposalHeaderForm
      {...rest}
      mode="create"
      submitLabel="Criar proposta"
      pendingLabel="Criando…"
      onCancel={() => router.push('/propostas')}
      onSubmit={async (values) => {
        const result = await callAction(() => create(values))
        if (result.ok) {
          toast.success('Proposta criada.')
          router.push(`/propostas/${result.data.id}/precificacao` as Route)
        } else if (result.code !== 'validation_error') {
          notifyError('Não foi possível criar a proposta. Tente novamente.')
        }
        return result
      }}
    />
  )
}
