import 'server-only'
import { z } from 'zod'
import { COMPONENT_KINDS, DIRECT_COST_RECURRENCES, SQUAD_ITEM_KINDS } from '@/domain/pricing/components'
import { MAX_DURATION_MONTHS, MIN_DURATION_MONTHS } from '@/domain/pricing/period'
import { LOSS_REASONS } from '@/domain/proposal/approval'
import { BILLING_MODELS } from '@/server/db/models/proposal'
import { bpSchema, centsSchema, fiscalYearSchema, nameSchema, objectId, versionSchema } from './registry'

/** Schemas Zod de borda das propostas (Server Actions e, na Fase 5 do produto, MCP). */

const localId = z.string().trim().min(1).max(64)

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'Informe uma data válida.')

const url = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .refine((v) => v === null || /^https:\/\/\S+$/.test(v), 'Informe um link válido, começando com https://.')

const probability = bpSchema.min(0, 'Informe a probabilidade entre 0% e 100%.').max(10_000, 'Informe a probabilidade entre 0% e 100%.')

export const RenewalSchema = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('proposal'), proposalId: objectId }),
    z.object({
      kind: z.literal('manual'),
      label: nameSchema(160),
      previousGrossCents: centsSchema,
    }),
  ])
  .nullable()

export const HeaderFields = z.object({
  clientId: objectId,
  title: z.string().trim().min(1, 'Informe o título da proposta.').max(160, 'Use no máximo 160 caracteres'),
  billingModel: z.enum(BILLING_MODELS),
  startYear: fiscalYearSchema,
  startMonth: z.number().int().min(0).max(11),
  durationMonths: z
    .number()
    .int('Informe a duração entre 1 e 60 meses.')
    .min(MIN_DURATION_MONTHS, 'Informe a duração entre 1 e 60 meses.')
    .max(MAX_DURATION_MONTHS, 'Informe a duração entre 1 e 60 meses.'),
  winProbabilityBp: probability.nullable(),
  validUntil: dateOnly.nullable(),
  links: z.object({ docsUrl: url, commercialUrl: url }),
  renewal: RenewalSchema,
})

export const CreateProposalInput = HeaderFields.extend({ buId: objectId })
export type CreateProposalInput = z.input<typeof CreateProposalInput>

const ProposalRef = z.object({ id: objectId, expectedVersion: versionSchema })

/** Rascunho: todos os campos. Aprovada/enviada/em negociação: só probabilidade e validade (D8 reduzido). */
export const UpdateHeaderInput = ProposalRef.extend(HeaderFields.partial().shape)
export type UpdateHeaderInput = z.input<typeof UpdateHeaderInput>

export const DecreaseReasonInput = ProposalRef.extend({
  decreaseReason: z.string().trim().min(1, 'Escreva o motivo da redução.').max(1_000),
})
export type DecreaseReasonInput = z.input<typeof DecreaseReasonInput>

export const ArchiveProposalInput = ProposalRef
export type ArchiveProposalInput = z.input<typeof ArchiveProposalInput>

const SquadItemSchema = z
  .object({
    id: localId,
    kind: z.enum(SQUAD_ITEM_KINDS),
    providerId: objectId.nullable(),
    positionId: objectId,
    dedicationBp: z
      .number()
      .int()
      .min(1, 'Informe a atuação entre 1% e 100%.')
      .max(10_000, 'Informe a atuação entre 1% e 100%.'),
    startOffset: z.number().int().min(0),
    months: z.number().int().min(1, 'Ajuste os meses para caber na proposta.'),
  })
  .refine((i) => (i.kind === 'provider') === (i.providerId !== null), { message: 'Escolha a pessoa.', path: ['providerId'] })

const DirectCostSchema = z.object({
  id: localId,
  description: z.string().trim().min(1, 'Informe a descrição.').max(160),
  amountCents: centsSchema,
  recurrence: z.enum(DIRECT_COST_RECURRENCES),
})

const ComponentSchema = z.object({
  kind: z.enum(COMPONENT_KINDS),
  markupBp: bpSchema.min(0, 'Informe um markup maior ou igual a zero.'),
  taxRateBp: bpSchema.min(0).max(9_999, 'Informe um imposto menor que 100%.'),
  discount: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('bp'), value: bpSchema.min(0).max(10_000) }),
    z.object({ kind: z.literal('cents'), value: centsSchema }),
  ]),
  squadItems: z.array(SquadItemSchema).max(60),
  directCosts: z.array(DirectCostSchema).max(60),
})

export const ScenarioComponentsSchema = z
  .array(ComponentSchema)
  .max(COMPONENT_KINDS.length)
  .refine((cs) => new Set(cs.map((c) => c.kind)).size === cs.length, 'Componente repetido no cenário.')

const VersionRef = z.object({ proposalId: objectId, versionId: objectId, expectedRev: versionSchema })

export const SaveScenarioInput = VersionRef.extend({ scenarioId: localId, components: ScenarioComponentsSchema })
export type SaveScenarioInput = z.input<typeof SaveScenarioInput>

/** Prévia sem gravar (Server Action de simulação): mesmo cálculo, nada persiste. */
export const SimulateScenarioInput = z.object({ proposalId: objectId, components: ScenarioComponentsSchema })
export type SimulateScenarioInput = z.input<typeof SimulateScenarioInput>

const scenarioName = z.string().trim().min(1, 'Informe o nome do cenário.').max(80, 'Use no máximo 80 caracteres')

export const AddScenarioInput = VersionRef.extend({ name: scenarioName, fromScenarioId: localId.nullable() })
export type AddScenarioInput = z.input<typeof AddScenarioInput>

export const RenameScenarioInput = VersionRef.extend({ scenarioId: localId, name: scenarioName })
export type RenameScenarioInput = z.input<typeof RenameScenarioInput>

export const ScenarioRefInput = VersionRef.extend({ scenarioId: localId })
export type ScenarioRefInput = z.input<typeof ScenarioRefInput>

const comment = z.string().trim().max(2_000).nullable().default(null)

export const SubmitInput = ProposalRef.extend({ decreaseReason: z.string().trim().max(1_000).nullable().default(null) })
export type SubmitInput = z.input<typeof SubmitInput>

export const DecisionInput = ProposalRef.extend({ comment })
export type DecisionInput = z.input<typeof DecisionInput>

export const TransitionInput = ProposalRef
export type TransitionInput = z.input<typeof TransitionInput>

export const MarkLostInput = ProposalRef.extend({ reason: z.enum(LOSS_REASONS), comment })
export type MarkLostInput = z.input<typeof MarkLostInput>

export const ListProposalsInput = z.object({
  buId: objectId.nullable().default(null),
  scope: z.enum(['open', 'all', 'won', 'lost', 'archived']).default('open'),
  status: z.enum(['draft', 'in_approval', 'approved', 'sent', 'negotiating', 'won', 'lost']).nullable().default(null),
  clientId: objectId.nullable().default(null),
  search: z.string().trim().max(120).default(''),
  billingModel: z.enum(BILLING_MODELS).nullable().default(null),
  /** Contadores Ganhas/Perdidas do kanban abrem a Lista filtrada pelo ano fiscal do desfecho. */
  outcomeYear: fiscalYearSchema.nullable().default(null),
})
export type ListProposalsInput = z.input<typeof ListProposalsInput>
