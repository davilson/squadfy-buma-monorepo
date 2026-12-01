import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { cents } from '../money/cents'
import { hourlyFromMonthly, implicitMargin, implicitMarginTone } from './reference-price'

describe('tabela de referência', () => {
  it('preço/hora = mês ÷ 160 (tela 13: R$ 44.000 → R$ 275)', () => {
    expect(hourlyFromMonthly(cents(4_400_000))).toBe(27_500)
    // R$ 26.000 → 162,50
    expect(hourlyFromMonthly(cents(2_600_000))).toBe(16_250)
  })

  it('margem implícita (tela 13: R$ 44.000 vs custo R$ 28.000 = 36,4%)', () => {
    expect(implicitMargin(cents(4_400_000), cents(2_800_000))).toBe(3636)
  })

  it('sem base ou preço zero → null', () => {
    expect(implicitMargin(cents(4_400_000), null)).toBeNull()
    expect(implicitMargin(cents(0), cents(100))).toBeNull()
  })

  it('margem negativa quando o custo passa do preço', () => {
    expect(implicitMargin(cents(1_000_000), cents(1_120_000))).toBe(-1200)
  })

  it('tom: ≥35% ok; 30–34,99% warn; <30% crit; sem base neutral', () => {
    expect(implicitMarginTone(bp(3636))).toBe('ok')
    expect(implicitMarginTone(bp(3500))).toBe('ok')
    expect(implicitMarginTone(bp(3300))).toBe('warn')
    expect(implicitMarginTone(bp(2700))).toBe('crit')
    expect(implicitMarginTone(null)).toBe('neutral')
  })
})
