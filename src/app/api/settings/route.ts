import { NextResponse } from 'next/server'
import { connection } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  await connection()

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ settings: data })
}
