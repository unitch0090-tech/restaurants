import { createAdminClient } from '@/lib/supabase/admin'

const DEFAULT_ADMIN = {
  email: 'doumbialayesoma@gmail.com',
  password: 'Layesoma90',
  full_name: 'Laye Soma Doumbia',
  role: 'admin' as const,
}

export async function bootstrapAdmin() {
  const supabase = createAdminClient()

  const { data: existing, error: listErr } = await supabase.auth.admin.listUsers()
  if (listErr) {
    console.error('[bootstrap] listUsers error:', listErr.message)
    return
  }

  const already = existing?.users?.find((u) => u.email === DEFAULT_ADMIN.email)
  if (already) {
    console.log('[bootstrap] Admin par défaut déjà présent')
    return
  }

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: DEFAULT_ADMIN.email,
    password: DEFAULT_ADMIN.password,
    email_confirm: true,
    user_metadata: {
      full_name: DEFAULT_ADMIN.full_name,
      role: DEFAULT_ADMIN.role,
    },
  })

  if (createErr) {
    console.error('[bootstrap] createUser error:', createErr.message)
    return
  }

  // Le trigger handle_new_user crée le profil, mais on force le role/full_name
  if (created.user) {
    await supabase
      .from('profiles')
      .update({ role: DEFAULT_ADMIN.role, full_name: DEFAULT_ADMIN.full_name })
      .eq('id', created.user.id)
  }

  console.log('[bootstrap] Admin par défaut créé :', DEFAULT_ADMIN.email)
}
