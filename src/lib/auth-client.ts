'use client'

import { createAuthClient } from 'better-auth/react'

/** Cliente do Better Auth no navegador (mesma origem; baseURL inferido). */
export const authClient = createAuthClient()
