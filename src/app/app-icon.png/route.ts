import { createClient } from '@supabase/supabase-js'
import { readFile } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'

export async function GET(request: NextRequest) {
  const requestedSize = Number(request.nextUrl.searchParams.get('size') ?? 512)
  const size = [32, 192, 512].includes(requestedSize) ? requestedSize : 512

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data: settings } = await supabase
      .from('site_settings')
      .select('logo_url')
      .eq('id', 1)
      .single()

    let source: Buffer
    if (settings?.logo_url) {
      try {
        const response = await fetch(settings.logo_url)
        if (!response.ok) throw new Error('Unable to fetch restaurant logo')
        source = Buffer.from(await response.arrayBuffer())
      } catch {
        source = await readFile('public/default-pwa-logo.svg')
      }
    } else {
      source = await readFile('public/default-pwa-logo.svg')
    }

    const icon = await sharp(source)
      .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .png()
      .toBuffer()

    return new NextResponse(icon, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    console.error('PWA icon generation failed:', error)
    return NextResponse.json({ error: 'Unable to generate PWA icon' }, { status: 500 })
  }
}
