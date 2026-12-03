import { describe, expect, it } from 'vitest'
import { availableEvents, canArchive, canEditProbabilityAndValidity, isFinal, isOpen, transition, type ProposalStatus } from './status'

describe('máquina de estados da proposta', () => {
  it('caminho feliz: rascunho → em aprovação → aprovada → enviada → em negociação → ganha', () => {
    let s: ProposalStatus = 'draft'
    s = transition(s, 'submit')
    expect(s).toBe('in_approval')
    s = transition(s, 'approve')
    expect(s).toBe('approved')
    s = transition(s, 'mark_sent')
    s = transition(s, 'mark_negotiating')
    expect(transition(s, 'mark_won')).toBe('won')
  })

  it('reprovar volta a rascunho', () => {
    expect(transition('in_approval', 'reject')).toBe('draft')
  })

  it('revisar volta a rascunho a partir de aprovada, enviada e em negociação', () => {
    for (const s of ['approved', 'sent', 'negotiating'] as const) expect(transition(s, 'revise')).toBe('draft')
    expect(() => transition('draft', 'revise')).toThrow(expect.objectContaining({ code: 'invalid_transition' }))
  })

  it('ganha só a partir de enviada ou em negociação', () => {
    expect(transition('sent', 'mark_won')).toBe('won')
    expect(() => transition('approved', 'mark_won')).toThrow(expect.objectContaining({ code: 'invalid_transition' }))
  })

  it('perdida a partir de qualquer status aberto; finais não mudam', () => {
    for (const s of ['draft', 'in_approval', 'approved', 'sent', 'negotiating'] as const) {
      expect(transition(s, 'mark_lost')).toBe('lost')
    }
    for (const s of ['won', 'lost'] as const) {
      expect(availableEvents(s)).toEqual([])
      expect(isFinal(s)).toBe(true)
      expect(isOpen(s)).toBe(false)
    }
  })

  it('não aprova rascunho nem envia sem aprovação', () => {
    expect(() => transition('draft', 'approve')).toThrow()
    expect(() => transition('draft', 'mark_sent')).toThrow()
    expect(() => transition('in_approval', 'submit')).toThrow()
  })

  it('só rascunho pode ser arquivado', () => {
    expect(canArchive('draft')).toBe(true)
    expect(canArchive('approved')).toBe(false)
  })

  it('validade e probabilidade editáveis em rascunho, aprovada, enviada e em negociação', () => {
    expect(canEditProbabilityAndValidity('sent')).toBe(true)
    expect(canEditProbabilityAndValidity('in_approval')).toBe(false)
    expect(canEditProbabilityAndValidity('won')).toBe(false)
  })
})
