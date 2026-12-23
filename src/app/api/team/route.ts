import { NextResponse } from 'next/server'
import { connection } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  await connection()

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, avatar_url')
    .eq('is_active', true)
    .neq('email', 'doumbialayesoma@gmail.com')
    .order('role', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const admins = (data ?? []).filter((p) => p.role === 'admin')
  const others = (data ?? []).filter((p) => p.role !== 'admin')
  const selected = [...admins.slice(0, 1), ...others.slice(0, 2)]

  return NextResponse.json({ team: selected })
}
