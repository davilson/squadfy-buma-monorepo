/** Tipo do item de custo (decisão D2): ferramenta ou benefício, numa coleção única. */
export const COST_ITEM_TYPES = ['tool', 'benefit'] as const
export type CostItemType = (typeof COST_ITEM_TYPES)[number]
