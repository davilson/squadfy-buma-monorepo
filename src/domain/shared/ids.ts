declare const brand: unique symbol
export type Brand<T, B extends string> = T & { readonly [brand]: B }

export type UserProfileId = Brand<string, 'UserProfileId'>
export type BusinessUnitId = Brand<string, 'BusinessUnitId'>
export type AuthUserId = Brand<string, 'AuthUserId'>
export type PositionId = Brand<string, 'PositionId'>
export type CostItemId = Brand<string, 'CostItemId'>
export type ProviderId = Brand<string, 'ProviderId'>
export type ClientId = Brand<string, 'ClientId'>

export const asUserProfileId = (id: string) => id as UserProfileId
export const asBusinessUnitId = (id: string) => id as BusinessUnitId
export const asAuthUserId = (id: string) => id as AuthUserId
export const asPositionId = (id: string) => id as PositionId
export const asCostItemId = (id: string) => id as CostItemId
export const asProviderId = (id: string) => id as ProviderId
export const asClientId = (id: string) => id as ClientId
