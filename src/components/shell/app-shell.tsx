import { Sidebar, type SidebarProps } from './sidebar'

export function AppShell({ children, ...sidebar }: SidebarProps & { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar {...sidebar} />
      <main className="min-w-0 flex-1 px-10 pt-8 pb-16">{children}</main>
    </div>
  )
}
