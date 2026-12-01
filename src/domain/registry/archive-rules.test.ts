import { describe, expect, it } from 'vitest'
import { assertCanArchive } from './archive-rules'

describe('assertCanArchive', () => {
  it('sem prestadores bloqueando → ok', () => {
    expect(() => assertCanArchive('business_unit', 0)).not.toThrow()
  })

  it('com prestadores ativos → archive_blocked com a contagem', () => {
    expect(() => assertCanArchive('position', 3)).toThrow(
      expect.objectContaining({ code: 'archive_blocked', details: { blockingCount: 3 } }),
    )
  })
})
