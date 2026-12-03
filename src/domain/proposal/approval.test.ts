import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { approvalCommentRequired, assertApprovalComment, assertLossReason, assertRejectionComment } from './approval'

describe('aprovação', () => {
  it('comentário obrigatório abaixo da meta, opcional na meta ou acima', () => {
    expect(approvalCommentRequired(bp(3_333), bp(3_500))).toBe(true)
    expect(approvalCommentRequired(bp(3_500), bp(3_500))).toBe(false)
    expect(approvalCommentRequired(bp(4_000), bp(3_500))).toBe(false)
  })

  it('BU sem meta ou cenário sem margem exige comentário', () => {
    expect(approvalCommentRequired(bp(4_000), null)).toBe(true)
    expect(approvalCommentRequired(null, bp(3_500))).toBe(true)
  })

  it('assertApprovalComment: comentário em branco não conta', () => {
    expect(() => assertApprovalComment('   ', bp(3_333), bp(3_500))).toThrow(expect.objectContaining({ code: 'comment_required' }))
    expect(() => assertApprovalComment('Cliente estratégico', bp(3_333), bp(3_500))).not.toThrow()
    expect(() => assertApprovalComment(null, bp(4_000), bp(3_500))).not.toThrow()
  })

  it('reprovação sempre exige comentário', () => {
    expect(() => assertRejectionComment('')).toThrow(expect.objectContaining({ code: 'comment_required' }))
    expect(() => assertRejectionComment('Time grande demais')).not.toThrow()
  })

  it('perda: motivo "outro" exige comentário', () => {
    expect(() => assertLossReason('price', null)).not.toThrow()
    expect(() => assertLossReason('other', ' ')).toThrow(expect.objectContaining({ code: 'comment_required' }))
    expect(() => assertLossReason('other', 'Projeto cancelado pelo cliente')).not.toThrow()
  })
})
