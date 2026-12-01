import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { getConnection } from '@/server/db/connection'
import { yearPlanPlugin } from '@/server/db/plugins/year-plan'
import { withTransaction } from '@/server/db/transaction'
import { createYearPlanRepo, type YearPlanDocBase } from '@/server/repositories/year-plans'
import { resetDb } from '../setup/factories'

type Doc = YearPlanDocBase & { thingId: Types.ObjectId; values: number[] }

const schema = new Schema({ thingId: { type: Schema.Types.ObjectId, required: true }, values: { type: [Number], required: true } })
schema.plugin(yearPlanPlugin, { collection: 'test_year_plans', entityField: 'thingId' })

function model(conn: Connection): Model<Doc> {
  return (conn.models.TestYearPlan as Model<Doc> | undefined) ?? conn.model<Doc>('TestYearPlan', schema, 'test_year_plans')
}

const repo = createYearPlanRepo<Doc, number[]>({
  model: async () => model(await getConnection()),
  entityField: 'thingId',
  toPayload: (d) => d.values,
  fromPayload: (values) => ({ values }),
})

const THING = '0000000000000000000000aa'
const meta = { createdBy: null }

beforeAll(async () => {
  await model(await getConnection()).syncIndexes()
})
beforeEach(async () => {
  await resetDb()
  await model(await getConnection()).syncIndexes()
})

describe('year plans (revisão por ano fiscal)', () => {
  it('ano vazio: salva a revisão 1 com expected 0', async () => {
    const { before, after } = await withTransaction((session) => repo.save(THING, 2027, 0, [1, 2], meta, { session }))
    expect(before).toBeNull()
    expect(after).toMatchObject({ revision: 1, isCurrent: true, payload: [1, 2], fiscalYear: 2027, entityId: THING })
  })

  it('salvar cria n+1 e mantém a anterior (substituída) no histórico', async () => {
    await withTransaction((session) => repo.save(THING, 2027, 0, [1], meta, { session }))
    const { before, after } = await withTransaction((session) => repo.save(THING, 2027, 1, [2], meta, { session }))
    expect(before?.revision).toBe(1)
    expect(after.revision).toBe(2)
    expect((await repo.current(THING, 2027))?.payload).toEqual([2])
    const history = await repo.history(THING, 2027)
    expect(history.map((h) => [h.revision, h.isCurrent, h.payload])).toEqual([
      [2, true, [2]],
      [1, false, [1]],
    ])
  })

  it('revisão desatualizada → conflict e nada muda', async () => {
    await withTransaction((session) => repo.save(THING, 2027, 0, [1], meta, { session }))
    await withTransaction((session) => repo.save(THING, 2027, 1, [2], meta, { session }))
    await expect(withTransaction((session) => repo.save(THING, 2027, 1, [3], meta, { session }))).rejects.toMatchObject({
      code: 'conflict',
    })
    expect((await repo.history(THING, 2027)).length).toBe(2)
  })

  it('createYear não sobrescreve ano existente', async () => {
    await withTransaction((session) => repo.createYear(THING, 2028, [9], meta, { session }))
    await expect(withTransaction((session) => repo.createYear(THING, 2028, [8], meta, { session }))).rejects.toMatchObject({
      code: 'year_exists',
    })
  })

  it('anos e vigentes por ano', async () => {
    await withTransaction((session) => repo.save(THING, 2026, 0, [1], meta, { session }))
    await withTransaction((session) => repo.save(THING, 2027, 0, [1], meta, { session }))
    expect(await repo.years(THING)).toEqual([2026, 2027])
    expect((await repo.currentMany(2027, null)).length).toBe(1)
    expect(await repo.currentMany(2027, [])).toEqual([])
  })

  it('índice parcial impede duas vigentes no mesmo ano', async () => {
    const M = model(await getConnection())
    const base = { thingId: THING, fiscalYear: 2027, values: [1], isCurrent: true }
    await M.create({ ...base, revision: 1 })
    await expect(M.create({ ...base, revision: 2 })).rejects.toMatchObject({ code: 11000 })
  })

  it('bloqueia delete e update que não seja supersede', async () => {
    const M = model(await getConnection())
    await M.create({ thingId: THING, fiscalYear: 2027, revision: 1, values: [1] })
    await expect(M.deleteOne({ thingId: THING })).rejects.toThrow(/append-only/)
    await expect(M.updateOne({ thingId: THING }, { $set: { values: [2] } })).rejects.toThrow(/append-only/)
    await expect(M.updateOne({ thingId: THING }, { $set: { isCurrent: true } })).rejects.toThrow(/append-only/)
  })
})
