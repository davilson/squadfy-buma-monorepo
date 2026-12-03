import { describe, expect, it } from 'vitest'
import { MYBAR_2027_REFERENCE as REF } from '../../../tests/fixtures/reference/mybar-2027'
import { bp } from '../money/bp'
import { cents } from '../money/cents'
import { NO_DISCOUNT, type ComponentInput } from './components'
import { period, yearMonth } from './period'
import { proposalPricing } from './proposal-pricing'
import { yearCostResolver } from './squad-cost'

/** Custos agregados entram como custo direto único (sem pessoas: nada de salário individual). */
const components: ComponentInput[] = REF.components.map((c) => ({
  kind: c.kind,
  markupBp: bp(c.markupBp),
  taxRateBp: bp(c.taxRateBp),
  discount: NO_DISCOUNT,
  squadItems: [],
  directCosts: [{ id: c.kind, description: 'custo agregado', amountCents: cents(c.costCents), recurrence: 'one_time' }],
}))

const result = proposalPricing(
  { components },
  {
    period: period(yearMonth(2027, 0), REF.durationMonths),
    resolveCost: yearCostResolver(new Map()),
    marginTargetBp: bp(3_500),
  },
)

describe('caso de referência MyBar 2027', () => {
  it('totais com os insumos documentados', () => {
    expect(result.totals).toMatchObject(REF.expected.totals)
  })

  it('valor do contrato por componente', () => {
    for (const c of result.components) {
      expect(c).toMatchObject(REF.expected.components[c.kind as keyof typeof REF.expected.components])
    }
  })

  it('margem 33,33% s/ sem imposto, 26,67% s/ contrato, markup efetivo 50%', () => {
    expect(result.marginOnNetBp).toBe(REF.expected.marginOnNetBp)
    expect(result.marginOnGrossBp).toBe(REF.expected.marginOnGrossBp)
    expect(result.effectiveMarkupBp).toBe(REF.expected.effectiveMarkupBp)
  })

  it('lucro bruto bate com a tela (R$ 459.199)', () => {
    expect(Math.round(result.totals.profitCents / 100)).toBe(REF.screen.profitReais)
  })

  // Paridade centavo a centavo depende dos valores exatos das células (decisão de 03/12/2026).
  it.runIf(REF.parity === 'confirmed')('paridade com a planilha: contrato igual ao da tela', () => {
    expect(Math.round(result.totals.grossCents / 100)).toBe(REF.screen.grossReais)
  })
  it.todo('paridade MyBar 2027 com a planilha (aguarda valores exatos das células)')
})
