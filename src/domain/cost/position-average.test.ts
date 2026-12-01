import { describe, expect, it } from 'vitest'
import { cents } from '../money/cents'
import { positionAverageMonthlyCost } from './position-average'

describe('positionAverageMonthlyCost', () => {
  it('média do custo mensal diluído (anual ÷ 12), arredondada uma vez', () => {
    // 139.200 e 168.000 por ano → 11.600 e 14.000/mês → média 12.800
    expect(positionAverageMonthlyCost([cents(13_920_000), cents(16_800_000)])).toBe(1_280_000)
  })

  it('sem prestadores ativos → null (Sem base)', () => {
    expect(positionAverageMonthlyCost([])).toBeNull()
  })
})
