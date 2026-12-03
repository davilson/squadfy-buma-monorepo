import Link from 'next/link'
import { cookies } from 'next/headers'
import { NewProposalForm } from '@/components/proposals/new-proposal-form'
import { PageHeader } from '@/components/shell/page-header'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Card, CardContent } from '@/components/ui/card'
import { requireActor } from '@/server/auth/get-actor'
import { pricingDefaultsService } from '@/server/services/pricing-defaults'
import { proposalsService } from '@/server/services/proposals'
import { BU_COOKIE, resolveSelectedBu } from '../../bu-cookie'
import { createProposal, loadRenewalCandidates } from '../actions'

export const metadata = { title: 'Nova proposta · BU Manager' }

/** T3 · Nova proposta. Sem `proposal.edit` → 404 (exceção 1.4.0). */
export default async function NewProposalPage() {
  const actor = await requireActor()
  const [options, jar] = await Promise.all([proposalsService.formOptions(actor), cookies()])
  const selected = resolveSelectedBu(jar.get(BU_COOKIE)?.value, options.businessUnits)
  const now = new Date().getFullYear()
  const years = [now - 1, now, now + 1, now + 2, now + 3]
  const resolved = await Promise.all(years.map((y) => pricingDefaultsService.resolve(y)))
  const defaultsByYear = Object.fromEntries(
    years.map((y, i) => {
      const r = resolved[i]
      return [y, { taxRateBp: r?.defaults.taxRateBp ?? 0, squadMarkupBp: r?.defaults.markupBp.squad ?? 0, sourceYear: r?.source?.fiscalYear ?? null }]
    }),
  )
  const businessUnits = selected ? [selected, ...options.businessUnits.filter((b) => b.id !== selected.id)] : options.businessUnits

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/propostas">Propostas</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Nova proposta</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageHeader context={selected?.name ?? 'Todas as BUs'} title="Nova proposta" />
      {options.clients.length === 0 ? (
        <Alert variant="info">
          <AlertTitle>Nenhum cliente ativo.</AlertTitle>
          <AlertDescription>
            Cadastre o cliente em Cadastros › Clientes antes de criar a proposta.{' '}
            <Link href="/cadastros/clientes" className="underline underline-offset-4">
              Ir para Clientes
            </Link>
          </AlertDescription>
        </Alert>
      ) : (
        <Card>
          <CardContent>
            <NewProposalForm
              businessUnits={businessUnits}
              clients={options.clients}
              years={years}
              defaultsByYear={defaultsByYear}
              create={createProposal}
              loadRenewalCandidates={loadRenewalCandidates}
            />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
