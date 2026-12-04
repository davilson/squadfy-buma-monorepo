import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { PROPOSAL_STATUSES, type ProposalStatus } from '@/domain/proposal/status'
import { LOSS_REASONS, type LossReason } from '@/domain/proposal/approval'
import { basePlugin, noDeletePlugin } from '../plugins/base'

export const BILLING_MODELS = ['monthly_allocation', 'fixed_scope', 'hour_bank'] as const
export type BillingModel = (typeof BILLING_MODELS)[number]

export const DECISION_KINDS = [
  'created',
  'submitted',
  'approved',
  'rejected',
  'sent',
  'negotiating',
  'revised',
  'won',
  'lost',
  'archived',
] as const
export type DecisionKind = (typeof DECISION_KINDS)[number]

/**
 * Cabeçalho e status da proposta (architecture.md). Valor do contrato nunca usa a chave
 * `contract` (o redactor mascararia na auditoria): o anterior da renovação é `previousGrossCents`.
 */
const schema = new Schema(
  {
    buId: { type: Schema.Types.ObjectId, required: true },
    clientId: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    billingModel: { type: String, enum: BILLING_MODELS, required: true },
    startYear: { type: Number, required: true },
    startMonth: { type: Number, required: true, min: 0, max: 11 },
    durationMonths: { type: Number, required: true, min: 1, max: 60 },
    winProbabilityBp: { type: Number, default: null, min: 0, max: 10_000 },
    validUntil: { type: Date, default: null },
    links: {
      docsUrl: { type: String, default: null },
      commercialUrl: { type: String, default: null },
    },
    renewal: {
      type: new Schema(
        {
          kind: { type: String, enum: ['proposal', 'manual'], required: true },
          proposalId: { type: Schema.Types.ObjectId, default: null },
          label: { type: String, default: null, trim: true, maxlength: 160 },
          previousGrossCents: { type: Number, default: null },
        },
        { _id: false },
      ),
      default: null,
    },
    decreaseReason: { type: String, default: null, trim: true, maxlength: 1_000 },
    status: { type: String, enum: PROPOSAL_STATUSES, required: true, default: 'draft' },
    currentVersionId: { type: Schema.Types.ObjectId, default: null },
    currentVersionNumber: { type: Number, required: true, default: 1 },
    ownerProfileId: { type: Schema.Types.ObjectId, required: true },
    outcome: {
      type: new Schema(
        {
          kind: { type: String, enum: ['won', 'lost'], required: true },
          at: { type: Date, required: true },
          versionId: { type: Schema.Types.ObjectId, required: true },
          reason: { type: String, enum: LOSS_REASONS, default: null },
          comment: { type: String, default: null, maxlength: 2_000 },
        },
        { _id: false },
      ),
      default: null,
    },
    decisions: {
      type: [
        new Schema(
          {
            kind: { type: String, enum: DECISION_KINDS, required: true },
            versionNumber: { type: Number, required: true },
            by: { type: Schema.Types.ObjectId, default: null },
            origin: { type: String, enum: ['screen', 'agent', 'system'], required: true },
            at: { type: Date, required: true },
            comment: { type: String, default: null, maxlength: 2_000 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { collection: 'proposals' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'proposals' })
schema.index({ buId: 1, status: 1, updatedAt: -1 })
schema.index({ clientId: 1 })
schema.index({ 'renewal.proposalId': 1 })

export interface ProposalDoc {
  _id: Types.ObjectId
  buId: Types.ObjectId
  clientId: Types.ObjectId
  title: string
  billingModel: BillingModel
  startYear: number
  startMonth: number
  durationMonths: number
  winProbabilityBp: number | null
  validUntil: Date | null
  links: { docsUrl: string | null; commercialUrl: string | null }
  renewal: {
    kind: 'proposal' | 'manual'
    proposalId: Types.ObjectId | null
    label: string | null
    previousGrossCents: number | null
  } | null
  decreaseReason: string | null
  status: ProposalStatus
  currentVersionId: Types.ObjectId | null
  currentVersionNumber: number
  ownerProfileId: Types.ObjectId
  outcome: {
    kind: 'won' | 'lost'
    at: Date
    versionId: Types.ObjectId
    reason: LossReason | null
    comment: string | null
  } | null
  decisions: {
    kind: DecisionKind
    versionNumber: number
    by: Types.ObjectId | null
    origin: 'screen' | 'agent' | 'system'
    at: Date
    comment: string | null
  }[]
  version: number
  archivedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export function proposalModel(conn: Connection): Model<ProposalDoc> {
  return (conn.models.Proposal as Model<ProposalDoc> | undefined) ?? conn.model<ProposalDoc>('Proposal', schema)
}
