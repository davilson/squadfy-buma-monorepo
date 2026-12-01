'use server'

import { revalidatePath } from 'next/cache'
import {
  referencePricesService,
  type CopyReferenceYearInput,
  type ReferenceYearRef,
  type SaveReferenceTableInput,
} from '@/server/services/reference-prices'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/cadastros/tabela-referencia')
  return r
}

export async function saveReferenceTable(input: SaveReferenceTableInput) {
  return done(await runAction((actor) => referencePricesService.save(actor, input)))
}

export async function copyReferenceYear(input: CopyReferenceYearInput) {
  return done(await runAction((actor) => referencePricesService.copyYear(actor, input)))
}

export async function loadReferenceHistory(input: ReferenceYearRef) {
  return runAction((actor) => referencePricesService.history(actor, input))
}
