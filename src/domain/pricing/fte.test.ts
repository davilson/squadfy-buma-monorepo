import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { scenarioFteHundredths } from './fte'

describe('scenarioFteHundredths', () => {
  it('3 pessoas a 100% + PM a 25% por 4 meses = 3,25 FTE', () => {
    const items = [
      { dedicationBp: bp(10_000), months: 4 },
      { dedicationBp: bp(10_000), months: 4 },
      { dedicationBp: bp(10_000), months: 4 },
      { dedicationBp: bp(2_500), months: 4 },
    ]
    expect(scenarioFteHundredths(items, 4)).toBe(325)
  })

  it('pessoa só em metade do período conta meio FTE', () => {
    expect(scenarioFteHundredths([{ dedicationBp: bp(10_000), months: 6 }], 12)).toBe(50)
  })

  it('sem itens = 0', () => {
    expect(scenarioFteHundredths([], 12)).toBe(0)
  })
})
