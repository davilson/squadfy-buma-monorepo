import { describe, expect, it } from 'vitest'
import { cents } from '../money/cents'
import { decreaseReasonRequired, renewalDelta } from './renewal'

describe('renovação', () => {
  it('MyBar 2027 vs. 2026: −R$ 373.083,64 (−17,8%)', () => {
    const d = renewalDelta(cents(172_199_600), cents(209_508_000))
    expect(d.deltaCents).toBe(-37_308_400)
    expect(d.deltaBp).toBe(-1_781)
    expect(decreaseReasonRequired(d)).toBe(true)
  })

  it('valor maior ou igual não exige motivo', () => {
    expect(decreaseReasonRequired(renewalDelta(cents(100), cents(100)))).toBe(false)
    expect(decreaseReasonRequired(renewalDelta(cents(200), cents(100)))).toBe(false)
  })

  it('contrato anterior zero: Δ em % indefinido', () => {
    expect(renewalDelta(cents(100), cents(0)).deltaBp).toBeNull()
  })

  it('sem renovação não exige motivo', () => {
    expect(decreaseReasonRequired(null)).toBe(false)
  })
})
