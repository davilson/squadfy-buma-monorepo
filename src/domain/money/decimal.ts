import DecimalBase from 'decimal.js'

/**
 * Decimal do projeto (ADR-003): precisão alta e arredondamento meio para longe do zero
 * (`ROUND_HALF_UP` do decimal.js), igual ao `ROUND` do Google Sheets. Arredondar só no resultado.
 */
export const Decimal = DecimalBase.clone({ precision: 40, rounding: DecimalBase.ROUND_HALF_UP })
export type Decimal = InstanceType<typeof Decimal>
