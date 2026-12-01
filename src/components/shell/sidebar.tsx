'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { BuSelector, type SelectBuAction } from './bu-selector'
import { UserMenu } from './user-menu'

export interface SidebarProps {
  nav: { href: Route; label: string }[]
  businessUnits: { id: string; name: string }[]
  selectedBuId: string | null
  user: { name: string | null; email: string }
  selectBu: SelectBuAction
}

/** Navegação só com texto (icon-guidelines); item ativo marcado com bolinha laranja + aria-current. */
export function Sidebar({ nav, businessUnits, selectedBuId, user, selectBu }: SidebarProps) {
  const pathname = usePathname()
  return (
    <aside className="sticky top-0 flex h-screen w-[250px] shrink-0 flex-col gap-8 border-r border-border bg-background px-5 py-6">
      <div className="flex flex-col gap-6">
        <p className="font-mono text-lg font-bold tracking-wide uppercase">BU Manager</p>
        <BuSelector businessUnits={businessUnits} selectedBuId={selectedBuId} selectBu={selectBu} />
      </div>
      <nav aria-label="Principal" className="flex-1">
        <ul className="flex flex-col gap-1">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
                    active && 'bg-muted font-medium text-foreground',
                  )}
                >
                  <span aria-hidden className={cn('size-1.5 rounded-full', active ? 'bg-primary' : 'bg-transparent')} />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <UserMenu user={user} />
    </aside>
  )
}
