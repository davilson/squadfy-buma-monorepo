declare const brand: unique symbol
export type Brand<T, B extends string> = T & { readonly [brand]: B }

export type UserProfileId = Brand<string, 'UserProfileId'>
export type BusinessUnitId = Brand<string, 'BusinessUnitId'>
export type AuthUserId = Brand<string, 'AuthUserId'>

export const asUserProfileId = (id: string) => id as UserProfileId
export const asBusinessUnitId = (id: string) => id as BusinessUnitId
export const asAuthUserId = (id: string) => id as AuthUserId
