import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  const { data: settings } = await supabase
    .from('site_settings')
    .select('restaurant_name')
    .eq('id', 1)
    .single()

  return NextResponse.json({
    name: settings?.restaurant_name ?? 'Le Gourmet',
    short_name: settings?.restaurant_name ?? 'Le Gourmet',
    description: 'Commandez et réservez en ligne',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#d97706',
    icons: [
      { src: '/app-icon.png?size=192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon.png?size=512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icon.png?size=512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  })
}
