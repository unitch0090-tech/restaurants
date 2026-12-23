import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabaseUser = await createClient()
  const { data: { user } } = await supabaseUser.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const { data: profile } = await supabaseUser
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 })
  }

  const { user_id, is_active } = await req.json()
  if (!user_id) return NextResponse.json({ error: 'user_id manquant' }, { status: 400 })
  if (user_id === user.id) {
    return NextResponse.json({ error: 'Impossible de modifier son propre compte' }, { status: 400 })
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from('profiles')
    .update({ is_active: Boolean(is_active) })
    .eq('id', user_id)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  // Si désactivé, on peut aussi bannir l'utilisateur dans auth.users
  if (!is_active) {
    await admin.auth.admin.updateUserById(user_id, { ban_duration: '876000h' }) // 100 ans
  } else {
    await admin.auth.admin.updateUserById(user_id, { ban_duration: 'none' })
  }

  return NextResponse.json({ ok: true })
}
