import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Optional one-time administrator provisioning for a new deployment.
 * Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD only for initial setup,
 * then remove the password from the deployment environment.
 */
export async function bootstrapAdmin() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim()
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD
  const fullName = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || null

  if (!email || !password) return

  const supabase = createAdminClient()
  const { data: existing, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })
  if (listError) {
    console.error('[bootstrap] Impossible de vérifier le compte admin:', listError.message)
    return
  }

  let user = existing.users.find((candidate) => candidate.email?.toLowerCase() === email.toLowerCase())
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    })
    if (error) {
      console.error('[bootstrap] Impossible de créer le compte admin:', error.message)
      return
    }
    user = data.user
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email ?? email,
      role: 'admin',
      full_name: fullName,
      is_active: true,
    })
  if (profileError) {
    console.error('[bootstrap] Impossible de promouvoir le compte admin:', profileError.message)
    return
  }

  console.info('[bootstrap] Compte administrateur initial prêt.')
}
