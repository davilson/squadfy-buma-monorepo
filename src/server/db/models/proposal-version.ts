import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { COMPONENT_KINDS, DIRECT_COST_RECURRENCES, SQUAD_ITEM_KINDS, type ComponentKind, type DirectCostRecurrence, type SquadItemKind } from '@/domain/pricing/components'
import type { VersionSnapshot } from '@/domain/proposal/snapshot'
import { noDeletePlugin } from '../plugins/base'

const squadItem = new Schema(
  {
    id: { type: String, required: true },
    kind: { type: String, enum: SQUAD_ITEM_KINDS, required: true },
    providerId: { type: Schema.Types.ObjectId, default: null },
    positionId: { type: Schema.Types.ObjectId, required: true },
    dedicationBp: { type: Number, required: true, min: 1, max: 10_000 },
    startOffset: { type: Number, required: true, min: 0 },
    months: { type: Number, required: true, min: 1 },
  },
  { _id: false },
)

const directCost = new Schema(
  {
    id: { type: String, required: true },
    description: { type: String, required: true, trim: true, maxlength: 160 },
    amountCents: { type: Number, required: true, min: 0 },
    recurrence: { type: String, enum: DIRECT_COST_RECURRENCES, required: true },
  },
  { _id: false },
)

const component = new Schema(
  {
    kind: { type: String, enum: COMPONENT_KINDS, required: true },
    markupBp: { type: Number, required: true, min: 0 },
    discount: {
      kind: { type: String, enum: ['bp', 'cents'], required: true },
      value: { type: Number, required: true, min: 0 },
    },
    taxRateBp: { type: Number, required: true, min: 0, max: 9_999 },
    squadItems: { type: [squadItem], default: [] },
    directCosts: { type: [directCost], default: [] },
  },
  { _id: false },
)

const scenario = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    isPrimary: { type: Boolean, required: true },
    archivedAt: { type: Date, default: null },
    components: { type: [component], default: [] },
  },
  { _id: false },
)

/**
 * Versão numerada da proposta com os cenários (ADR-008, emenda epic-003). Enquanto `frozenAt` é
 * null, a versão é viva (rascunho). No envio grava `snapshot` e `frozenAt` e passa a ser imutável:
 * o repositório só altera versões não congeladas (exceto `outcome`). `rev` é o controle otimista.
 * O snapshot contém custo por pessoa: nunca sai daqui sem `person.salary.view`.
 */
const schema = new Schema(
  {
    proposalId: { type: Schema.Types.ObjectId, required: true },
    number: { type: Number, required: true, min: 1 },
    scenarios: { type: [scenario], default: [] },
    defaultsRef: {
      type: new Schema({ fiscalYear: Number, revision: Number }, { _id: false }),
      default: null,
    },
    frozenAt: { type: Date, default: null },
    snapshot: { type: Schema.Types.Mixed, default: null },
    outcome: { type: String, enum: ['approved', 'rejected', 'superseded', null], default: null },
    rev: { type: Number, required: true, default: 0 },
    updatedBy: { type: Schema.Types.ObjectId, default: null },
  },
  { collection: 'proposal_versions', timestamps: true, versionKey: false, strict: 'throw', minimize: false },
)
schema.plugin(noDeletePlugin, { collection: 'proposal_versions' })
schema.index({ proposalId: 1, number: 1 }, { unique: true })

export interface SquadItemDoc {
  id: string
  kind: SquadItemKind
  providerId: Types.ObjectId | null
  positionId: Types.ObjectId
  dedicationBp: number
  startOffset: number
  months: number
}

export interface ComponentDoc {
  kind: ComponentKind
  markupBp: number
  discount: { kind: 'bp' | 'cents'; value: number }
  taxRateBp: number
  squadItems: SquadItemDoc[]
  directCosts: { id: string; description: string; amountCents: number; recurrence: DirectCostRecurrence }[]
}

export interface ScenarioDoc {
  id: string
  name: string
  isPrimary: boolean
  archivedAt: Date | null
  components: ComponentDoc[]
}

export type VersionOutcome = 'approved' | 'rejected' | 'superseded'

export interface ProposalVersionDoc {
  _id: Types.ObjectId
  proposalId: Types.ObjectId
  number: number
  scenarios: ScenarioDoc[]
  defaultsRef: { fiscalYear: number; revision: number } | null
  frozenAt: Date | null
  snapshot: VersionSnapshot | null
  outcome: VersionOutcome | null
  rev: number
  updatedBy: Types.ObjectId | null
  createdAt: Date
  updatedAt: Date
}

export function proposalVersionModel(conn: Connection): Model<ProposalVersionDoc> {
  return (
    (conn.models.ProposalVersion as Model<ProposalVersionDoc> | undefined) ??
    conn.model<ProposalVersionDoc>('ProposalVersion', schema)
  )
}
