'use server'

import { revalidatePath } from 'next/cache'
import {
  costItemsService,
  type ArchiveCostItemInput,
  type CopyCostItemsYearInput,
  type CostItemHistoryRef,
  type CreateCostItemInput,
  type SaveCostItemPricesInput,
  type UpdateCostItemInput,
} from '@/server/services/cost-items'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/cadastros', 'layout')
  return r
}

export async function createCostItem(input: CreateCostItemInput) {
  return done(await runAction((actor) => costItemsService.create(actor, input)))
}

export async function updateCostItem(input: UpdateCostItemInput) {
  return done(await runAction((actor) => costItemsService.update(actor, input)))
}

export async function archiveCostItem(input: ArchiveCostItemInput) {
  return done(await runAction((actor) => costItemsService.archive(actor, input)))
}

export async function saveCostItemPrices(input: SaveCostItemPricesInput) {
  return done(await runAction((actor) => costItemsService.savePrices(actor, input)))
}

export async function copyCostItemsYear(input: CopyCostItemsYearInput) {
  return done(await runAction((actor) => costItemsService.copyYear(actor, input)))
}

export async function loadCostItemHistory(input: CostItemHistoryRef) {
  return runAction((actor) => costItemsService.history(actor, input))
}
