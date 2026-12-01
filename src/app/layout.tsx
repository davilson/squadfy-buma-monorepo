import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { AssertiveAnnouncer } from '@/components/feedback/notify'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import './globals.css'

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] })
const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['700'],
})

export const metadata: Metadata = {
  title: 'BU Manager',
  description: 'Gestão financeira e comercial das BUs da Squadfy',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`dark ${inter.variable} ${jetbrainsMono.variable} h-full`}>
      <body className="min-h-full">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
        <AssertiveAnnouncer />
      </body>
    </html>
  )
}
