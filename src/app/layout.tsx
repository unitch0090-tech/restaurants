import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { CartProvider } from '@/context/CartContext'
import { PublicSettingsProvider } from '@/context/PublicSettingsContext'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import PwaRegister from '@/components/PwaRegister'

const inter = Inter({ subsets: ['latin'] })

export const instant = false

export const metadata: Metadata = {
  title: 'Le Gourmet — Restaurant',
  description: 'Commandez et réservez en ligne',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/app-icon.png?size=32&v=20261226', type: 'image/png', sizes: '32x32' },
      { url: '/app-icon.png?size=192&v=20261226', type: 'image/png', sizes: '192x192' },
      { url: '/app-icon.png?size=512&v=20261226', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/app-icon.png?size=192&v=20261226', type: 'image/png', sizes: '192x192' }],
    shortcut: '/app-icon.png?size=512&v=20261226',
  },
  appleWebApp: {
    capable: true,
    title: 'Le Gourmet',
  },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const { data: settings } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .single()

  return (
    <html lang="fr">
      <body className={inter.className}>
        <PublicSettingsProvider settings={settings ?? {}}>
          <AuthProvider>
            <CartProvider>{children}</CartProvider>
            <PwaRegister />
          </AuthProvider>
        </PublicSettingsProvider>
      </body>
    </html>
  )
}
